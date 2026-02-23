"use server";

import { storageProvider } from "@/src/lib/storage";
import { revalidatePath } from "next/cache";
import { sampleUploads, referenceUploads } from "@/src/db/schema";
import { db } from "@/src/lib/db";
import { eq } from "drizzle-orm";
import { validateSampleUploads, validateGenomeUpload, validateAnnotationUploads, ValidatedUploadFile } from "@/src/server/uploads/validation";
import { markSampleReady } from "@/src/server/samples/transitions";
import { UploadType } from "@/src/lib/storage/types";

/* =========================
   Base Upload Orchestrator
   ========================= */

type BaseUploadConfig = {
  files: File[];
  projectId?: string;
  userId: string;

  validate: (files: File[]) => ValidatedUploadFile[];

  storageNamespace: UploadType;

  insertRow: (args: {
    originalName: string;
    size: number;
  }) => Promise<{ id: string }>;

  updateAfterStore: (args: {
    id: string;
    storedPath: string;
    checksum: string;
  }) => Promise<void>;

  finalize?: (args: { id: string }) => Promise<void>;

  revalidate?: string;
};

async function uploadFileBase(config: BaseUploadConfig) {
  const validated = config.validate(config.files);

  for (const fileData of validated) {
    // 1️⃣ Insert DB row
    const row = await config.insertRow({
      originalName: fileData.originalName,
      size: fileData.size,
    });

    // 2️⃣ Store file
    const { storedPath, checksum } = await storageProvider.storeFile({
      uploadType: config.storageNamespace,
      uploadId: row.id,
      projectId: config.projectId ?? "global",
      entityId: row.id,
      originalFilename: fileData.originalName,
      file: fileData.file,
    });

    // 3️⃣ Update row
    await config.updateAfterStore({
      id: row.id,
      storedPath,
      checksum,
    });

    // 4️⃣ Optional finalize
    if (config.finalize) {
      await config.finalize({ id: row.id });
    }
  }

  if (config.revalidate) {
    revalidatePath(config.revalidate);
  }
}

export async function uploadSample(
  projectId: string,
  userId: string,
  files: File[],
) {
  return uploadFileBase({
    files,
    userId,
    projectId,
    validate: validateSampleUploads,
    storageNamespace: "sample",

    insertRow: async ({ originalName, size }) => {
      const [row] = await db.insert(sampleUploads).values({
        userId,
        projectId,
        originalFilename: originalName,
        storedPath: "",
        fileSizeBytes: size,
        status: "UPLOADING",
        retentionExpiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      }).returning();

      return { id: row.id };
    },

    updateAfterStore: async ({ id, storedPath, checksum }) => {
      await db.update(sampleUploads)
        .set({ storedPath, checksum })
        .where(eq(sampleUploads.id, id));
    },

    finalize: async ({ id }) => {
      await markSampleReady(id);
    },

    revalidate: `/projects/${projectId}`,
  });
}

export async function uploadReference(
  userId: string,
  type: "GENOME_FASTA" | "GENOME_ANNOTATION" | "TDNA_FASTA",
  files: File[],
) {
  const validator =
    type === "GENOME_FASTA"
      ? validateGenomeUpload
      : validateAnnotationUploads;

  const referenceTypeToStorage: Record<
    "GENOME_FASTA" | "GENOME_ANNOTATION" | "TDNA_FASTA",
    UploadType
  > = {
    GENOME_FASTA: "genome",
    GENOME_ANNOTATION: "annotation",
    TDNA_FASTA: "tdna",
  };

  return uploadFileBase({
    files,
    userId,
    validate: validator,
    storageNamespace: referenceTypeToStorage[type],

    insertRow: async ({ originalName, size }) => {
      const [row] = await db.insert(referenceUploads).values({
        userId,
        type,
        originalFilename: originalName,
        storedPath: "",
        fileSizeBytes: size,
        status: "UPLOADING",
        retentionExpiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      }).returning();

      return { id: row.id };
    },

    updateAfterStore: async ({ id, storedPath, checksum }) => {
      await db.update(referenceUploads)
        .set({ storedPath, checksum, status: "READY" })
        .where(eq(referenceUploads.id, id));
    },
  });
}
