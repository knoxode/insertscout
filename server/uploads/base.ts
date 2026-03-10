"use server";

import { storageProvider } from "@/lib/storage";
import { revalidatePath } from "next/cache";
import { ValidatedUploadFile } from "server/uploads/validation";
import { UploadType } from "@/lib/storage/types";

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

export async function uploadFileBase(config: BaseUploadConfig) {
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
      projectId: config.projectId,
      userId: config.userId,
      entityId: row.id,
      originalFilename: fileData.originalName,
      source: {
        kind: "file",
        file: fileData.file,
        sizeBytes: fileData.size,
      },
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

