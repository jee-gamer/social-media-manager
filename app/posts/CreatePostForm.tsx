"use client";

import type { Platform } from "@prisma/client";
import { useMemo, useRef, useState } from "react";
import { UploadCloud, Send } from "lucide-react";
import { platformLabels } from "@/lib/platforms/config";
import type { PlatformCapability } from "@/lib/platforms/types";

type SourceVideoResponse = {
  sourceVideo: {
    id: string;
    originalFilename: string;
  };
};

export function CreatePostForm({ capabilities }: { capabilities: PlatformCapability[] }) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [titleCaption, setTitleCaption] = useState("");
  const [selectedPlatforms, setSelectedPlatforms] = useState<Platform[]>([]);
  const [sourceVideoId, setSourceVideoId] = useState<string | null>(null);
  const [videoName, setVideoName] = useState("");
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const readyPlatforms = useMemo(
    () => capabilities.filter((capability) => capability.canPublish),
    [capabilities]
  );

  async function inspectVideo(file: File) {
    const objectUrl = URL.createObjectURL(file);
    const video = document.createElement("video");
    video.preload = "metadata";

    const metadata = await new Promise<{ duration: number; width: number; height: number }>(
      (resolve, reject) => {
        video.onloadedmetadata = () => {
          resolve({
            duration: video.duration,
            width: video.videoWidth,
            height: video.videoHeight
          });
        };
        video.onerror = () => reject(new Error("Could not read video metadata."));
        video.src = objectUrl;
      }
    );

    return { objectUrl, ...metadata };
  }

  async function handleFileChange(file: File | undefined) {
    if (!file) return;
    setMessage(null);
    setBusy(true);

    try {
      if (!file.type.startsWith("video/")) {
        throw new Error("Choose a video file.");
      }

      const metadata = await inspectVideo(file);
      if (metadata.duration > 60) {
        URL.revokeObjectURL(metadata.objectUrl);
        throw new Error("Short-Form Video must be one minute or shorter.");
      }

      const formData = new FormData();
      formData.append("file", file);
      formData.append("durationSeconds", String(metadata.duration));
      formData.append("width", String(metadata.width));
      formData.append("height", String(metadata.height));

      const response = await fetch("/api/uploads", {
        method: "POST",
        body: formData
      });
      const data = (await response.json()) as SourceVideoResponse | { error: string };
      if (!response.ok || "error" in data) {
        throw new Error("error" in data ? data.error : "Upload failed.");
      }

      setSourceVideoId(data.sourceVideo.id);
      setVideoName(data.sourceVideo.originalFilename);
      setPreviewUrl(metadata.objectUrl);
    } catch (error) {
      setSourceVideoId(null);
      setVideoName("");
      setPreviewUrl(null);
      setMessage(error instanceof Error ? error.message : "Upload failed.");
    } finally {
      setBusy(false);
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage(null);
    setBusy(true);

    try {
      const response = await fetch("/api/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          titleCaption,
          sourceVideoId,
          platforms: selectedPlatforms
        })
      });
      const data = (await response.json()) as { postBatch?: { id: string }; error?: string };
      if (!response.ok || !data.postBatch) {
        throw new Error(data.error ?? "Could not create Post Batch.");
      }

      window.location.href = `/posts/${data.postBatch.id}`;
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not publish.");
      setBusy(false);
    }
  }

  return (
    <form className="grid two" onSubmit={handleSubmit}>
      <section className="panel stack">
        <div className="field">
          <label htmlFor="video">Short-Form Video</label>
          <input
            accept="video/*"
            id="video"
            onChange={(event) => void handleFileChange(event.target.files?.[0])}
            ref={fileInputRef}
            type="file"
          />
          <p className="muted small">Maximum duration: one minute. The app stores the Source Video locally.</p>
        </div>

        {previewUrl ? (
          <video className="video-preview" controls src={previewUrl} />
        ) : (
          <div className="panel stack" style={{ alignItems: "center", justifyContent: "center", minHeight: 240 }}>
            <UploadCloud size={32} aria-hidden />
            <p className="muted">No video selected</p>
          </div>
        )}

        {videoName ? <p className="small">Uploaded: {videoName}</p> : null}

        <div className="field">
          <label htmlFor="titleCaption">Title/Caption</label>
          <textarea
            id="titleCaption"
            maxLength={2200}
            onChange={(event) => setTitleCaption(event.target.value)}
            placeholder="Write the one text field used across selected platforms."
            value={titleCaption}
          />
        </div>
      </section>

      <aside className="panel stack">
        <h2 style={{ margin: 0 }}>Platforms</h2>
        {readyPlatforms.length === 0 ? (
          <div className="notice">No platforms are configured and connected yet.</div>
        ) : null}
        <div className="platform-list">
          {capabilities.map((capability) => {
            const checked = selectedPlatforms.includes(capability.platform);
            return (
              <label className="platform-option" key={capability.platform}>
                <input
                  checked={checked}
                  disabled={!capability.canPublish || busy}
                  onChange={(event) => {
                    setSelectedPlatforms((current) =>
                      event.target.checked
                        ? [...current, capability.platform]
                        : current.filter((platform) => platform !== capability.platform)
                    );
                  }}
                  type="checkbox"
                />
                <span>
                  <strong>{platformLabels[capability.platform]}</strong>
                  <br />
                  <span className="muted small">
                    {capability.canPublish ? "Ready to publish" : capability.disabledReason}
                  </span>
                </span>
              </label>
            );
          })}
        </div>

        {message ? <div className="notice">{message}</div> : null}

        <button
          className="button"
          disabled={busy || !sourceVideoId || !titleCaption.trim() || selectedPlatforms.length === 0}
          type="submit"
        >
          <Send size={18} aria-hidden />
          Publish Now
        </button>
      </aside>
    </form>
  );
}
