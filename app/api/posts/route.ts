import type { Platform } from "@prisma/client";
import { NextResponse } from "next/server";
import { enqueuePublish } from "@/lib/jobs/post-jobs";
import { getPlatformCapabilities } from "@/lib/platforms/adapters";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      titleCaption?: string;
      sourceVideoId?: string;
      platforms?: Platform[];
    };

    if (!body.titleCaption?.trim()) {
      return NextResponse.json({ error: "Title/Caption is required." }, { status: 400 });
    }

    if (!body.sourceVideoId) {
      return NextResponse.json({ error: "Source Video is required." }, { status: 400 });
    }

    if (!body.platforms || body.platforms.length === 0) {
      return NextResponse.json({ error: "Select at least one connected platform." }, { status: 400 });
    }

    const capabilities = await getPlatformCapabilities();
    const availablePlatforms = new Set(
      capabilities.filter((capability) => capability.canPublish).map((capability) => capability.platform)
    );

    const selectedPlatforms = [...new Set(body.platforms)];
    const unavailable = selectedPlatforms.filter((platform) => !availablePlatforms.has(platform));
    if (unavailable.length > 0) {
      return NextResponse.json(
        { error: `These platforms are not ready: ${unavailable.join(", ")}` },
        { status: 400 }
      );
    }

    const connectedAccounts = await prisma.connectedAccount.findMany({
      where: { platform: { in: selectedPlatforms } }
    });
    const accountByPlatform = new Map(
      connectedAccounts.map((account) => [account.platform, account.id])
    );

    const postBatch = await prisma.postBatch.create({
      data: {
        titleCaption: body.titleCaption.trim(),
        sourceVideoId: body.sourceVideoId,
        platformPosts: {
          create: selectedPlatforms.map((platform) => ({
            platform,
            connectedAccountId: accountByPlatform.get(platform),
            status: "queued"
          }))
        },
        activityLogs: {
          create: {
            eventType: "post_batch_created",
            message: "Post Batch created."
          }
        }
      },
      include: { platformPosts: true }
    });

    for (const platformPost of postBatch.platformPosts) {
      enqueuePublish(platformPost.id);
    }

    return NextResponse.json({ postBatch });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Post Batch creation failed." },
      { status: 400 }
    );
  }
}
