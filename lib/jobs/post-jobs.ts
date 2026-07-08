import type { PlatformPostStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getAdapter } from "@/lib/platforms/adapters";
import { aggregatePostBatchStatus } from "@/lib/status";

type Job = () => Promise<void>;

const queue: Job[] = [];
let running = false;

function enqueue(job: Job) {
  queue.push(job);
  void drain();
}

async function drain() {
  if (running) return;
  running = true;

  while (queue.length > 0) {
    const job = queue.shift();
    if (job) {
      try {
        await job();
      } catch (error) {
        console.error(error);
      }
    }
  }

  running = false;
}

async function refreshBatchStatus(postBatchId: string) {
  const platformPosts = await prisma.platformPost.findMany({
    where: { postBatchId },
    select: { status: true }
  });

  await prisma.postBatch.update({
    where: { id: postBatchId },
    data: {
      status: aggregatePostBatchStatus(platformPosts.map((post) => post.status))
    }
  });
}

async function updatePlatformPostStatus(input: {
  platformPostId: string;
  status: PlatformPostStatus;
  lastError?: string | null;
  platformPostIdFromProvider?: string;
  platformMediaId?: string;
  platformUrl?: string;
  deletedAt?: Date | null;
}) {
  const platformPost = await prisma.platformPost.update({
    where: { id: input.platformPostId },
    data: {
      status: input.status,
      lastError: input.lastError,
      platformPostId: input.platformPostIdFromProvider,
      platformMediaId: input.platformMediaId,
      platformUrl: input.platformUrl,
      deletedAt: input.deletedAt
    }
  });

  await refreshBatchStatus(platformPost.postBatchId);
  return platformPost;
}

export function enqueuePublish(platformPostId: string) {
  enqueue(async () => {
    const platformPost = await prisma.platformPost.findUniqueOrThrow({
      where: { id: platformPostId },
      include: {
        postBatch: { include: { sourceVideo: true } },
        connectedAccount: true
      }
    });

    await updatePlatformPostStatus({
      platformPostId,
      status: "publishing",
      lastError: null
    });

    await prisma.activityLog.create({
      data: {
        postBatchId: platformPost.postBatchId,
        platformPostId,
        eventType: "publish_started",
        message: `${platformPost.platform} publish started.`
      }
    });

    try {
      if (!platformPost.connectedAccountId) {
        throw new Error("Platform is not connected.");
      }

      const result = await getAdapter(platformPost.platform).publish({
        sourceVideoPath: platformPost.postBatch.sourceVideo.storagePath,
        titleCaption: platformPost.postBatch.titleCaption,
        connectedAccountId: platformPost.connectedAccountId
      });

      await updatePlatformPostStatus({
        platformPostId,
        status: "published",
        lastError: null,
        platformPostIdFromProvider: result.platformPostId,
        platformMediaId: result.platformMediaId,
        platformUrl: result.platformUrl
      });

      await prisma.activityLog.create({
        data: {
          postBatchId: platformPost.postBatchId,
          platformPostId,
          eventType: "publish_succeeded",
          message: `${platformPost.platform} publish succeeded.`
        }
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Publish failed.";
      await updatePlatformPostStatus({
        platformPostId,
        status: "publish_failed",
        lastError: message
      });
      await prisma.activityLog.create({
        data: {
          postBatchId: platformPost.postBatchId,
          platformPostId,
          eventType: "publish_failed",
          message
        }
      });
    }
  });
}

export function enqueueDelete(platformPostId: string) {
  enqueue(async () => {
    const platformPost = await prisma.platformPost.findUniqueOrThrow({
      where: { id: platformPostId }
    });

    if (platformPost.status !== "published") return;

    await updatePlatformPostStatus({
      platformPostId,
      status: "deleting",
      lastError: null
    });

    try {
      if (!platformPost.connectedAccountId || !platformPost.platformPostId) {
        throw new Error("Platform post does not have enough provider data for deletion.");
      }

      const result = await getAdapter(platformPost.platform).delete({
        platformPostId: platformPost.platformPostId,
        platformMediaId: platformPost.platformMediaId,
        connectedAccountId: platformPost.connectedAccountId
      });

      if (result.status === "deleted") {
        await updatePlatformPostStatus({
          platformPostId,
          status: "deleted",
          lastError: null,
          deletedAt: new Date()
        });
        await prisma.activityLog.create({
          data: {
            postBatchId: platformPost.postBatchId,
            platformPostId,
            eventType: "deletion_succeeded",
            message: `${platformPost.platform} deletion succeeded.`
          }
        });
        return;
      }

      const unsupported = result.status === "unsupported";
      await updatePlatformPostStatus({
        platformPostId,
        status: unsupported ? "delete_unsupported" : "delete_failed",
        lastError: result.reason
      });
      await prisma.activityLog.create({
        data: {
          postBatchId: platformPost.postBatchId,
          platformPostId,
          eventType: unsupported ? "deletion_unsupported" : "deletion_failed",
          message: result.reason
        }
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Deletion failed.";
      await updatePlatformPostStatus({
        platformPostId,
        status: "delete_failed",
        lastError: message
      });
      await prisma.activityLog.create({
        data: {
          postBatchId: platformPost.postBatchId,
          platformPostId,
          eventType: "deletion_failed",
          message
        }
      });
    }
  });
}

export function enqueueRetry(platformPostId: string) {
  enqueue(async () => {
    const platformPost = await prisma.platformPost.findUniqueOrThrow({
      where: { id: platformPostId }
    });

    await prisma.activityLog.create({
      data: {
        postBatchId: platformPost.postBatchId,
        platformPostId,
        eventType: "retry_requested",
        message: `${platformPost.platform} retry requested.`
      }
    });

    if (platformPost.status === "publish_failed") {
      enqueuePublish(platformPostId);
    } else if (platformPost.status === "delete_failed") {
      enqueueDelete(platformPostId);
    }
  });
}
