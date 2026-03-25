import { db } from "../../db";
import { sampleUploads } from "../../schema";
import { eq } from "drizzle-orm";

export async function insertRowPreSampleUploadDB({
  userId,
  projectId,
  originalName,
  checksum,
  size
}: {

  userId: string,
  projectId: string,
  originalName: string,
  checksum: string,
  size: number
}) {

  const [id] = await db
    .insert(sampleUploads)
    .values({
      userId,
      projectId,
      originalFilename: originalName,
      checksum,
      storedPath: "",
      fileSizeBytes: size,
      status: "UPLOADING",
      retentionExpiresAt: new Date(
        Date.now() + 30 * 24 * 60 * 60 * 1000
      ),
    })
    .returning({ id: sampleUploads.id, status: sampleUploads.status });

  return id;
}

export async function updateAfterSampleUploadStoreDB({
  id,
  storedPath
}: {

  id: string,
  storedPath: string
}) {

  const [result] = await db
    .update(sampleUploads)
    .set({
      storedPath,
      status: "READY",
    })
    .where(eq(sampleUploads.id, id))
    .returning({ id: sampleUploads.id, status: sampleUploads.status });

  return result;
}
