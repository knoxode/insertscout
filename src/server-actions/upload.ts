"use server";

import { db } from "@/src/lib/db";
import { sampleUploads } from "@/src/db/schema";
import { eq } from "drizzle-orm";
import { UploadType } from "@/src/lib/storage/types";
import { storageProvider } from "@/src/lib/storage";
import { getCurrentUser } from "@/src/server-actions/auth/getCurrentUser";
import { validateFileUpload } from "@/src/server-actions/validation/sampleupload";
import { revalidatePath } from "next/cache";

async function createUploadRecord(
  userId: string,
  projectId: string,
  originalFilename: string,
  size: number,
) {
  const [upload] = await db
    .insert(sampleUploads)
    .values({
      userId,
      projectId,
      originalFilename,
      storedPath: "",
      fileSizeBytes: size,
      retentionExpiresAt: new Date(
        Date.now() + 1000 * 60 * 60 * 24 * 30
      ),
    })
    .returning();

  return upload;
}

async function markUploadReady(
  uploadId: string,
  storedPath: string,
  checksum: string
) {
  await db
    .update(sampleUploads)
    .set({
      storedPath,
      checksum,
      status: "READY",
    })
    .where(eq(sampleUploads.id, uploadId));
}

async function markUploadFailed(uploadId: string) {
  await db
    .update(sampleUploads)
    .set({ status: "FAILED" })
    .where(eq(sampleUploads.id, uploadId));
}

export default async function Upload(
  projectId: string,
  callerUploadType: UploadType,
  pathToRevalidate: string,
  formData: FormData
) {
  const user = await getCurrentUser();
  if (!user) throw new Error("Unauthorized");

  const rawFiles = formData.getAll("files") as File[];
  const validatedFiles = validateFileUpload(rawFiles);

  for (const validated of validatedFiles) {
    const upload = await createUploadRecord(
      user.id,
      projectId,
      validated.originalName,
      validated.size
    );

    try {
      const { storedPath, checksum } =
        await storageProvider.storeFile({
          uploadType: callerUploadType,
          projectId,
          entityId: upload.id,
          originalFilename: validated.originalName,
          file: validated.file,
        });

      await markUploadReady(upload.id, storedPath, checksum);

    } catch (err) {
      await markUploadFailed(upload.id);
      throw err;
    }
  }
  revalidatePath(`"${pathToRevalidate}"`)
}
