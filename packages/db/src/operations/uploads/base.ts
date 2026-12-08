import { db } from "../../db";
import { referenceUploads } from "../../schema";
import { and, eq } from "drizzle-orm";

/** Reference uploads start with a 30 day retention window. */
const REFERENCE_UPLOAD_RETENTION_MS = 30 * 24 * 60 * 60 * 1000;

function nextRetentionExpiry() {
  return new Date(Date.now() + REFERENCE_UPLOAD_RETENTION_MS);
}

export async function insertReferenceUploadDB({
  userId,
  type,
  originalName,
  checksum,
  size
}: {
  userId: string,
  type: typeof referenceUploads.$inferInsert["type"],
  originalName: string,
  checksum: string,
  size: number
}) {

  const [id] = await db.insert(referenceUploads).values({
    userId,
    type, // DB enum value
    originalFilename: originalName,
    storedPath: "",
    checksum,
    fileSizeBytes: size,
    status: "UPLOADING",
    retentionExpiresAt: nextRetentionExpiry(),
  }).returning({ id: referenceUploads.id });

  return id;
}

/**
 * Finds the upload row that owns a `(user, type, checksum)` slot.
 *
 * `reference_uploads` has a unique index on that triple, so the row has to be
 * inspected before inserting an identical file again.
 */
export async function findReferenceUploadByChecksumDB({
  userId,
  type,
  checksum,
}: {
  userId: string,
  type: typeof referenceUploads.$inferInsert["type"],
  checksum: string,
}) {
  const [row] = await db
    .select()
    .from(referenceUploads)
    .where(
      and(
        eq(referenceUploads.userId, userId),
        eq(referenceUploads.type, type),
        eq(referenceUploads.checksum, checksum)
      )
    )
    .limit(1);

  return row ?? null;
}

/**
 * Recycles an existing upload row back to `UPLOADING` so an identical file can
 * be stored again after a failed or deleted attempt.
 */
export async function recycleReferenceUploadDB({
  id,
  originalName,
  size,
}: {
  id: string,
  originalName: string,
  size: number,
}) {
  const [row] = await db
    .update(referenceUploads)
    .set({
      originalFilename: originalName,
      fileSizeBytes: size,
      storedPath: "",
      status: "UPLOADING",
      retentionExpiresAt: nextRetentionExpiry(),
      deletionRequestedAt: null,
      deletedAt: null,
    })
    .where(eq(referenceUploads.id, id))
    .returning({ id: referenceUploads.id });

  return row ?? null;
}

export async function updateAfterReferenceUploadStoreDB({
  id,
  storedPath
}: {
  id: string,
  storedPath: string
}) {
  const [result] = await db.update(referenceUploads)
    .set({
      storedPath,
      status: "READY",
    })
    .where(eq(referenceUploads.id, id))
    .returning({
      id: referenceUploads.id,
      status: referenceUploads.status
    });
  return result;
}
