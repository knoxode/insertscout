
import { db } from "@/lib/db";
import { eq } from "drizzle-orm";
import { sampleUploads } from "@/db/schema";
import { uploadFileBase } from "./base";
import { validateSampleUploads } from "server/uploads/validation";

export type SampleFastqMeta = {
  name: string,

};

export type SampleUploadType = typeof sampleUploads.$inferInsert["originalFilename"];
export async function uploadSample(
  userId: string,
  projectId: string,
  files: File[]
) {
  return uploadFileBase({
    files,
    userId,
    projectId,
    validate: validateSampleUploads,
    storageNamespace: "sample",

    insertRow: async ({ originalName, size }) => {
      const [row] = await db
        .insert(sampleUploads)
        .values({
          userId,
          projectId,
          originalFilename: originalName,
          storedPath: "",
          fileSizeBytes: size,
          status: "UPLOADING",
          retentionExpiresAt: new Date(
            Date.now() + 30 * 24 * 60 * 60 * 1000
          ),
        })
        .returning();

      return { id: row.id };
    },

    updateAfterStore: async ({ id, storedPath, checksum }) => {
      await db
        .update(sampleUploads)
        .set({
          storedPath,
          checksum,
          status: "READY",
        })
        .where(eq(sampleUploads.id, id));
    },
    revalidate: `/projects/${projectId}`,
  });
}
