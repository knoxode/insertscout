"use server";

import { storageProvider } from "@/lib/storage";
import { revalidatePath } from "next/cache";
import type { BaseUploadConfig } from "./types";

/* =========================
   Base Upload Orchestrator
   ========================= */


export async function uploadFileBase(config: BaseUploadConfig) {
  const validated = await config.validate(config.files);

  for (const fileData of validated) {
    // 1️⃣ Insert DB row
    const row = await config.insertRow({
      originalName: fileData.originalName,
      size: fileData.size,
      checksum: fileData.checksum
    });

    // 2️⃣ Store file
    const { storedPath } = await storageProvider.storeFile({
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

