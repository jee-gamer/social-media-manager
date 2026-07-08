import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { prisma } from "@/lib/prisma";

const oneMinute = 60;

export function uploadRoot() {
  return path.resolve(process.cwd(), process.env.UPLOAD_DIR ?? "uploads");
}

export async function saveSourceVideo(input: {
  file: File;
  durationSeconds?: number;
  width?: number;
  height?: number;
}) {
  if (!input.file.type.startsWith("video/")) {
    throw new Error("Only video files can be uploaded.");
  }

  if (input.durationSeconds && input.durationSeconds > oneMinute) {
    throw new Error("Short-Form Video must be one minute or shorter.");
  }

  const buffer = Buffer.from(await input.file.arrayBuffer());
  const extension = path.extname(input.file.name) || ".video";
  const safeName = `${crypto.randomUUID()}${extension}`;
  const directory = uploadRoot();
  await mkdir(directory, { recursive: true });

  const storagePath = path.join(directory, safeName);
  await writeFile(storagePath, buffer);

  return prisma.sourceVideo.create({
    data: {
      storagePath,
      originalFilename: input.file.name,
      mimeType: input.file.type,
      sizeBytes: input.file.size,
      durationSeconds: input.durationSeconds ? Math.round(input.durationSeconds) : null,
      width: input.width ? Math.round(input.width) : null,
      height: input.height ? Math.round(input.height) : null
    }
  });
}
