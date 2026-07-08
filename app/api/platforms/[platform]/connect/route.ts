import { NextResponse } from "next/server";
import { getAdapter } from "@/lib/platforms/adapters";
import { platforms } from "@/lib/platforms/config";
import type { Platform } from "@/lib/platforms/types";

function isPlatform(value: string): value is Platform {
  return platforms.includes(value as Platform);
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ platform: string }> }
) {
  const { platform } = await params;
  if (!isPlatform(platform)) {
    return NextResponse.json({ error: "Unknown platform." }, { status: 404 });
  }

  try {
    const url = await getAdapter(platform).getOAuthStartUrl();
    return NextResponse.redirect(url);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not start OAuth." },
      { status: 400 }
    );
  }
}
