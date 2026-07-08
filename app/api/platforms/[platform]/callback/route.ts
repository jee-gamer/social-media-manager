import { NextResponse } from "next/server";
import { getAdapter } from "@/lib/platforms/adapters";
import { platforms } from "@/lib/platforms/config";
import type { Platform } from "@/lib/platforms/types";

function isPlatform(value: string): value is Platform {
  return platforms.includes(value as Platform);
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ platform: string }> }
) {
  const { platform } = await params;
  if (!isPlatform(platform)) {
    return NextResponse.json({ error: "Unknown platform." }, { status: 404 });
  }

  try {
    await getAdapter(platform).handleOAuthCallback(new URL(request.url).searchParams);
    return NextResponse.redirect(new URL("/settings", request.url));
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "OAuth callback failed." },
      { status: 400 }
    );
  }
}
