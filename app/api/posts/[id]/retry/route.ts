import { NextResponse } from "next/server";
import { enqueueRetry } from "@/lib/jobs/post-jobs";
import { prisma } from "@/lib/prisma";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const postBatch = await prisma.postBatch.findUniqueOrThrow({
    where: { id },
    include: { platformPosts: true }
  });

  for (const platformPost of postBatch.platformPosts) {
    if (platformPost.status === "publish_failed" || platformPost.status === "delete_failed") {
      enqueueRetry(platformPost.id);
    }
  }

  return NextResponse.json({ ok: true });
}
