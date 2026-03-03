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
import { storeJobFile } from "./operations/storeJobFile";

export class BaseStorageProvider implements StorageProvider {
  constructor(
    private backend: StorageBackend,
    private storageBase = DEFAULT_STORAGE_BASE
  ) { }

  async resolveAbsolutePath(storedPath: string): Promise<string> {
    return this.storageBase + storedPath;
  }

  async storeJobFile(
    jobId: string,
    filename: string,
    file: File
  ) {
    return storeJobFile(this.backend, jobId, filename, file);
  };

  async storeFile(input: StoreFileInput): Promise<StoreFileResult> {
    const { destFinal, destTemp, storedFilename } =
      buildStoragePath(input);

    const { checksum } = await uploadWithChecksum(
      this.backend,
      input.file,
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
      sizeBytes: (input.file as any).size ?? null,
    });

    return { storedPath: destFinal, checksum };
  }
}
