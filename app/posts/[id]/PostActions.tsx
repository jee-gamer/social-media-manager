"use client";

import { useState } from "react";
import { RefreshCcw, Trash2, CheckCircle2 } from "lucide-react";

export function DeleteBatchButton({ postBatchId }: { postBatchId: string }) {
  const [busy, setBusy] = useState(false);

  async function handleDelete() {
    if (!window.confirm("Start a Deletion Attempt for this Post Batch?")) return;
    setBusy(true);
    await fetch(`/api/posts/${postBatchId}/delete`, { method: "POST" });
    window.location.reload();
  }

  return (
    <button className="button danger" disabled={busy} onClick={() => void handleDelete()} type="button">
      <Trash2 size={16} aria-hidden />
      Delete Batch
    </button>
  );
}

export function RetryBatchButton({ postBatchId }: { postBatchId: string }) {
  const [busy, setBusy] = useState(false);

  async function handleRetry() {
    setBusy(true);
    await fetch(`/api/posts/${postBatchId}/retry`, { method: "POST" });
    window.location.reload();
  }

  return (
    <button className="button secondary" disabled={busy} onClick={() => void handleRetry()} type="button">
      <RefreshCcw size={16} aria-hidden />
      Retry Failed
    </button>
  );
}

export function ManualResolutionButton({ platformPostId }: { platformPostId: string }) {
  const [busy, setBusy] = useState(false);

  async function handleResolve() {
    const note = window.prompt("Manual Resolution note", "Handled outside the app.");
    if (note === null) return;
    setBusy(true);
    await fetch(`/api/platform-posts/${platformPostId}/manual-resolution`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ note })
    });
    window.location.reload();
  }

  return (
    <button className="button secondary" disabled={busy} onClick={() => void handleResolve()} type="button">
      <CheckCircle2 size={16} aria-hidden />
      Manual Resolution
    </button>
  );
}
