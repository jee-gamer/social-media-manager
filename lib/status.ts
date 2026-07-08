import type { PlatformPostStatus, PostBatchStatus } from "@prisma/client";

export function aggregatePostBatchStatus(statuses: PlatformPostStatus[]): PostBatchStatus {
  if (statuses.length === 0) return "publish_failed";

  const allDeleted = statuses.every((status) =>
    ["deleted", "manually_resolved", "delete_unsupported"].includes(status)
  );
  if (allDeleted) return "deleted";

  const anyDeleting = statuses.some((status) => status === "deleting");
  if (anyDeleting) return "deleting";

  const anyDeleted = statuses.some((status) =>
    ["deleted", "manually_resolved", "delete_unsupported", "delete_failed"].includes(status)
  );
  if (anyDeleted) {
    return statuses.some((status) => status === "delete_failed")
      ? "delete_failed"
      : "partially_deleted";
  }

  const allPublished = statuses.every((status) => status === "published");
  if (allPublished) return "published";

  const anyPublished = statuses.some((status) => status === "published");
  const anyFailed = statuses.some((status) => status === "publish_failed");
  if (anyPublished && anyFailed) return "partially_published";
  if (anyFailed) return "publish_failed";

  return "publishing";
}

export function labelStatus(status: string) {
  return status
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}
