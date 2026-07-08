import { NextResponse } from "next/server";
import { getPlatformCapabilities } from "@/lib/platforms/adapters";

export async function GET() {
  return NextResponse.json({ platforms: await getPlatformCapabilities() });
}
