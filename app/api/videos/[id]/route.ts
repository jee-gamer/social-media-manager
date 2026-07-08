import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const sourceVideo = await prisma.sourceVideo.findUnique({ where: { id } });

  if (!sourceVideo) {
    return NextResponse.json({ error: "Video not found." }, { status: 404 });
  }

  const fileStat = await stat(sourceVideo.storagePath);
  const stream = createReadStream(sourceVideo.storagePath);

  return new Response(stream as unknown as BodyInit, {
    headers: {
      "Content-Type": sourceVideo.mimeType,
      "Content-Length": String(fileStat.size),
      "Accept-Ranges": "bytes"
    }
  });
}
