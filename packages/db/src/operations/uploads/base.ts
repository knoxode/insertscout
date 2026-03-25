import { db } from "../../db";
import { referenceUploads, sampleUploads } from "../../schema";
import { eq } from "drizzle-orm";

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
    retentionExpiresAt: new Date(
      Date.now() + 30 * 24 * 60 * 60 * 1000
    ),
  }).returning({ id: referenceUploads.id });

  return id;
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
