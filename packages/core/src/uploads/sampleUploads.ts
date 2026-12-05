import { validateSampleUploads } from "./validation";
import { insertRowPreSampleUploadDB, updateAfterSampleUploadStoreDB } from "@insertscout/db/operations/uploads";
import { storageProvider, type UploadType, type StoreFileResult } from "@insertscout/storage";
export type SampleFastqMeta = {
  name: string,

};

export async function uploadSample(
  userId: string,
  projectId: string,
  files: File[]
) {

  const validatedFiles = await validateSampleUploads(files);
  const results: { id: string; status: string }[] = [];

  for (const validatedFile of validatedFiles) {
    const insertRowDBCall = await insertRowPreSampleUploadDB({
      userId,
      projectId,
      originalName: validatedFile.originalName,
      checksum: validatedFile.checksum,
      size: validatedFile.size
    });

    if (!insertRowDBCall) {
      throw new Error(`[CORE - uploadReference]: Inserting a new Database Row for the uploaded referencence failed: ${validatedFile.originalName}`)
    }

    const storageAttemptResult: StoreFileResult = await storageProvider.storeFile({

      uploadType: "sample" as UploadType,
      uploadId: insertRowDBCall.id,
      userId,
      projectId,
      entityId: insertRowDBCall.id,
      originalFilename: validatedFile.originalName,
      source: {
        kind: "file",
        file: validatedFile.file,
        sizeBytes: validatedFile.size
      },

    })

    if (!storageAttemptResult.storedPath || !storageAttemptResult.checksum) {
      throw new Error(`[CORE - uploadReference]: Storage Layer failed after successful database row was inserted. referenceUpload ID: ${insertRowDBCall.id}, fileName: ${validatedFile.originalName}`)
    }

    const postStorageDBCall = await updateAfterSampleUploadStoreDB({
      id: insertRowDBCall.id,
      storedPath: storageAttemptResult.storedPath
    });

    results.push({
      id: postStorageDBCall!.id,
      status: postStorageDBCall!.status

    })
  }
  return results;
}
