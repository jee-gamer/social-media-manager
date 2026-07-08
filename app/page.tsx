import Link from "next/link";
import { ExternalLink, PlusCircle } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { platformLabels } from "@/lib/platforms/config";
import { labelStatus } from "@/lib/status";

function statusTone(status: string) {
  if (status.includes("failed")) return "bad";
  if (status.includes("partial") || status.includes("deleting")) return "warn";
  if (status.includes("published") || status.includes("deleted")) return "ok";
  return "neutral";
}

export default async function DashboardPage() {
  const postBatches = await prisma.postBatch.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      sourceVideo: true,
      platformPosts: { orderBy: { createdAt: "asc" } }
    }
  });

  return (
    <>
      <section className="page-header">
        <div>
          <h1>Post Batches</h1>
          <p>Every Publish Action stays visible, including failed, partially deleted, and manually resolved posts.</p>
        </div>
        <Link className="button" href="/posts">
          <PlusCircle size={18} aria-hidden />
          New Post Batch
        </Link>
      </section>

      {postBatches.length === 0 ? (
        <section className="panel stack">
          <h2>No Post Batches yet</h2>
          <p className="muted">Create the first one after configuring and connecting at least one platform.</p>
        </section>
      ) : (
        <section className="grid">
          {postBatches.map((batch) => (
            <article className="card stack" key={batch.id}>
              <div className="row">
                <div>
                  <h2 style={{ margin: "0 0 6px" }}>{batch.titleCaption}</h2>
                  <p className="muted small">
                    {batch.createdAt.toLocaleString()} · {batch.sourceVideo.originalFilename}
                  </p>
                </div>
                <span className={`status ${statusTone(batch.status)}`}>{labelStatus(batch.status)}</span>
              </div>
              <div className="platform-list">
                {batch.platformPosts.map((post) => (
                  <div className="row" key={post.id}>
                    <span>{platformLabels[post.platform]}</span>
                    <span className={`status ${statusTone(post.status)}`}>{labelStatus(post.status)}</span>
                  </div>
                ))}
              </div>
              <Link className="button secondary" href={`/posts/${batch.id}`}>
                <ExternalLink size={16} aria-hidden />
                Open Details
              </Link>
            </article>
          ))}
        </section>
      )}
    </>
  );
}
