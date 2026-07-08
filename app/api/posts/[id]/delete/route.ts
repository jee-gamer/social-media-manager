import { NextResponse } from "next/server";
import { enqueueDelete } from "@/lib/jobs/post-jobs";
import { prisma } from "@/lib/prisma";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const postBatch = await prisma.postBatch.update({
    where: { id },
    data: {
      status: "deleting",
      deletionRequestedAt: new Date(),
      activityLogs: {
        create: {
          eventType: "deletion_requested",
          message: "Deletion Attempt requested."
        }
      }
    },
    include: { platformPosts: true }
  });

  for (const platformPost of postBatch.platformPosts) {
    enqueueDelete(platformPost.id);
  }

  return NextResponse.json({ postBatch });
}
