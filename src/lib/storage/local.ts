import { mkdir, writeFile } from "fs/promises";
import path from "path";
import crypto from "crypto";
import { StorageProvider, StoreFileInput } from "@/src/lib/storage/types";
import { resolveNamespace } from "@/src/lib/storage/paths";

export const localStorageProvider: StorageProvider = {
  async storeFile({
    uploadType,
    uploadId,
    projectId,
    entityId,
    originalFilename,
    file,
  }: StoreFileInput) {
    const namespace = resolveNamespace(uploadType);

    const relativeDir = path.join(
      namespace,
      projectId,
      entityId
    );

    const absoluteDir = path.join(process.cwd(), "storage", relativeDir);
    await mkdir(absoluteDir, { recursive: true });

    const ext = originalFilename.includes(".")
      ? originalFilename.substring(originalFilename.lastIndexOf("."))
      : "";

    const storedFilename = `${entityId}${ext}`;
    const absolutePath = path.join(absoluteDir, storedFilename);

    const buffer = Buffer.from(await file.arrayBuffer());
    await writeFile(absolutePath, buffer);

    const checksum = crypto
      .createHash("sha256")
      .update(buffer)
      .digest("hex");

    return {
      storedPath: path.join(relativeDir, storedFilename),
      checksum,
    };
  },
};
