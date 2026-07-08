import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { platformLabels } from "@/lib/platforms/config";
import { labelStatus } from "@/lib/status";
import { DeleteBatchButton, ManualResolutionButton, RetryBatchButton } from "./PostActions";

function statusTone(status: string) {
  if (status.includes("failed")) return "bad";
  if (status.includes("unsupported") || status.includes("partial") || status.includes("deleting")) return "warn";
  if (status.includes("published") || status.includes("deleted") || status.includes("resolved")) return "ok";
  return "neutral";
}

export default async function PostBatchDetailPage({
  params
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const postBatch = await prisma.postBatch.findUnique({
    where: { id },
    include: {
      sourceVideo: true,
      platformPosts: { orderBy: { createdAt: "asc" } },
      activityLogs: { orderBy: { createdAt: "desc" } }
    }
  });

  if (!postBatch) notFound();

  const hasRetryable = postBatch.platformPosts.some((post) =>
    ["publish_failed", "delete_failed"].includes(post.status)
  );

  return (
    <>
      <section className="page-header">
        <div>
          <h1>{postBatch.titleCaption}</h1>
          <p>
            {postBatch.createdAt.toLocaleString()} ·{" "}
            <span className={`status ${statusTone(postBatch.status)}`}>{labelStatus(postBatch.status)}</span>
          </p>
        </div>
        <div className="row">
          {hasRetryable ? <RetryBatchButton postBatchId={postBatch.id} /> : null}
          <DeleteBatchButton postBatchId={postBatch.id} />
        </div>
      </section>

      <section className="grid two">
        <div className="stack">
          <article className="panel stack">
            <h2 style={{ margin: 0 }}>Source Video</h2>
            <video className="video-preview" controls src={`/api/videos/${postBatch.sourceVideo.id}`} />
            <p className="muted small">
              {postBatch.sourceVideo.originalFilename}
              {postBatch.sourceVideo.durationSeconds
                ? ` · ${postBatch.sourceVideo.durationSeconds}s`
                : ""}
            </p>
          </article>

          <article className="panel stack">
            <h2 style={{ margin: 0 }}>Platform Posts</h2>
            <table className="table">
              <thead>
                <tr>
                  <th>Platform</th>
                  <th>Status</th>
                  <th>Result</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {postBatch.platformPosts.map((post) => (
                  <tr key={post.id}>
                    <td>{platformLabels[post.platform]}</td>
                    <td>
                      <span className={`status ${statusTone(post.status)}`}>{labelStatus(post.status)}</span>
                    </td>
                    <td>
                      {post.platformUrl ? (
                        <Link href={post.platformUrl} target="_blank">
                          <ExternalLink size={14} aria-hidden /> Open
                        </Link>
                      ) : (
                        <span className="muted small">{post.lastError ?? "No platform URL yet."}</span>
                      )}
                    </td>
                    <td>
                      {["delete_failed", "delete_unsupported", "publish_failed"].includes(post.status) ? (
                        <ManualResolutionButton platformPostId={post.id} />
                      ) : (
                        <span className="muted small">No action</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </article>
        </div>

        <aside className="panel stack">
          <h2 style={{ margin: 0 }}>Activity Log</h2>
          {postBatch.activityLogs.length === 0 ? (
            <p className="muted">No activity yet.</p>
          ) : (
            <ul className="activity">
              {postBatch.activityLogs.map((log) => (
                <li key={log.id}>
                  <strong>{labelStatus(log.eventType)}</strong>
                  <br />
                  <span>{log.message}</span>
                  <br />
                  <span className="muted small">{log.createdAt.toLocaleString()}</span>
                </li>
              ))}
            </ul>
          )}
        </aside>
      </section>
    </>
  );
}
