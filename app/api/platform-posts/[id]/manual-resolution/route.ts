import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { aggregatePostBatchStatus } from "@/lib/status";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = (await request.json().catch(() => ({}))) as { note?: string };

  const platformPost = await prisma.platformPost.update({
    where: { id },
    data: {
      status: "manually_resolved",
      manuallyResolvedAt: new Date(),
      manualResolutionNote: body.note?.trim() || null,
      lastError: null
    }
  });

  await prisma.activityLog.create({
    data: {
      postBatchId: platformPost.postBatchId,
      platformPostId: platformPost.id,
      eventType: "manual_resolution_recorded",
      message: body.note?.trim() || "Manual Resolution recorded."
    }
  });

  const platformPosts = await prisma.platformPost.findMany({
    where: { postBatchId: platformPost.postBatchId },
    select: { status: true }
  });

  await prisma.postBatch.update({
    where: { id: platformPost.postBatchId },
    data: {
      status: aggregatePostBatchStatus(platformPosts.map((post) => post.status))
    }
  });

  return NextResponse.json({ platformPost });
}
