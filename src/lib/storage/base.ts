import type {
  StorageProvider,
  StorageBackend,
  StoreFileInput,
  StoreFileResult,
} from "@/lib/storage/types";

import { DEFAULT_STORAGE_BASE } from "./constants";
import { buildStoragePath } from "./operations/buildStoragePath";
import { uploadWithChecksum } from "./operations/uploadWithChecksum";
import { finalizeUpload } from "./operations/finalizeUpload";
import { writeMetadata } from "./operations/writeMetadata";

import path from "path";
import fs from "fs/promises";

export abstract class BaseStorageProvider implements StorageProvider {
  constructor(
    protected backend: StorageBackend,
    private storageBase = DEFAULT_STORAGE_BASE
  ) { }

  async storeFile(input: StoreFileInput): Promise<StoreFileResult> {
    const { destFinal, destTemp, storedFilename } =
      buildStoragePath(input);

    const { checksum } = await uploadWithChecksum(
      this.backend,
      input.source,
      destTemp
    );

    await finalizeUpload(this.backend, destTemp, destFinal);


    await writeMetadata(this.backend, destFinal, {
      uploadType: input.uploadType,
      uploadId: input.uploadId ?? null,
      projectId: input.projectId,
      entityId: input.entityId,
      originalFilename: input.originalFilename,
      storedFilename,
      storedRelativePath: destFinal,
      checksum,
      uploadedAt: new Date().toISOString(),
      sizeBytes: input.source.sizeBytes,
    });




    return { storedPath: destFinal, checksum };
  }

  async delete(storedPath: string): Promise<string> {
    if (this.backend?.delete) {

      try {
        await this.backend.delete(storedPath);

        return `Deleted: ${storedPath}`;
      } catch (e: any) {
        return `Error occurred during deletion: ${e.message ?? e}`;
      }
    } else {
      return `[STORAGE_PROVIDER INTERNAL ERROR]: Backend somehow doesn't have a deletion function`;
    }
  }

  async materializeToLocalPath(storedPath: string): Promise<string> {
    // Normalize storedPath to POSIX-style key
    const key = storedPath.replace(/^\/+/, "");

    // Resolve absolute path relative to storage base
    const absolute = path.resolve(
      this.storageBase,
      ...key.split("/")
    );

    // Fail fast if missing
    const exists = await this.backend.exists(storedPath);
    if (!exists) {
      throw new Error(`Stored file does not exist: ${storedPath}`);
    }

    console.info("[storage] materialized", {
      storedPath,
      absolutePath: absolute,
    });

    return absolute;
  }


  async readText(storedPath: string): Promise<string> {
    const exists = await this.backend.exists(storedPath);
    if (!exists) {
      throw new Error(`Stored file does not exist: ${storedPath}`);
    }

    // If backend can give absolute path (local filesystem)
    if (this.backend.getAbsolutePath) {
      const absolute = this.backend.getAbsolutePath(storedPath);
      return fs.readFile(absolute, "utf8");
    }

    // Otherwise fallback: materialize locally first
    const localPath = await this.materializeToLocalPath(storedPath);
    return fs.readFile(localPath, "utf8");
  }

  abstract getPublicUrl(
    storedPath: string,
    options?: { expiresIn?: number }
  ): Promise<string>;
}
