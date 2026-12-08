import type { referenceUploads } from "@insertscout/db/schema";

export type ReferenceUploadStatus =
  (typeof referenceUploads.$inferSelect)["status"];

/**
 * Statuses whose existing row can be taken over by a fresh upload of the same
 * bytes. `reference_uploads` is unique on `(userId, type, checksum)`, so a
 * failed or deleted attempt must not block the checksum forever.
 */
const RECYCLABLE_STATUSES: ReadonlySet<ReferenceUploadStatus> = new Set([
  "UPLOADING",
  "FAILED",
  "DELETED",
]);

/** A `DELETING` or live (`READY`) row still owns the checksum. */
export function canRecycleReferenceUpload(status: string): boolean {
  return RECYCLABLE_STATUSES.has(status as ReferenceUploadStatus);
}
