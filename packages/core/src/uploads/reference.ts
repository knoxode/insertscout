import {
  validateGenomeUpload,
  validateAnnotationUploads,
  validateTdnaUpload,
} from "./validation";
import {
  finalizeReferenceUpload,
  findReferenceUploadByChecksumDB,
  recycleReferenceUploadDB,
  updateAfterReferenceUploadStoreDB,
} from "@insertscout/db/operations/uploads";
import { jobQueue } from "@insertscout/queue";
import { storageProvider, type UploadType, type StoreFileResult } from "@insertscout/storage";
import type { GenomeFastaMeta, GenomeAnnotationMeta, TdnaFastaMeta } from "./types";
import type { GenomeFastaFinalizeArgs, TdnaFastaFinalizeArgs, ReferenceUploadType } from "@insertscout/db/operations/uploads";
import { insertReferenceUploadDB } from "@insertscout/db/operations/uploads";
import { ReferenceUploadConflictError } from "./errors";
import { canRecycleReferenceUpload } from "./referenceUploadPolicy";

const referenceTypeToStorage: Record<
  ReferenceUploadType,
  UploadType
> = {
  GENOME_FASTA: "genome",
  GENOME_ANNOTATION: "annotation",
  TDNA_FASTA: "tdna",
};

/**
 * Returns an upload id that is safe to store into for this checksum.
 *
 * `reference_uploads` is unique on `(userId, type, checksum)`, so an identical
 * file cannot simply be inserted again. A live upload is reported as a
 * conflict; a failed, deleted or abandoned one is recycled in place.
 */
async function startReferenceUpload({
  userId,
  type,
  validatedFile,
}: {
  userId: string;
  type: ReferenceUploadType;
  validatedFile: { originalName: string; checksum: string; size: number };
}) {
  const existing = await findReferenceUploadByChecksumDB({
    userId,
    type,
    checksum: validatedFile.checksum,
  });

  if (existing && !canRecycleReferenceUpload(existing.status)) {
    throw new ReferenceUploadConflictError(
      existing.originalFilename || validatedFile.originalName
    );
  }

  if (existing) {
    const recycled = await recycleReferenceUploadDB({
      id: existing.id,
      originalName: validatedFile.originalName,
      size: validatedFile.size,
    });

    if (!recycled) {
      throw new Error(
        `[CORE - uploadReference]: Recycling the existing reference upload failed: ${validatedFile.originalName}`
      );
    }

    return recycled.id;
  }

  const inserted = await insertReferenceUploadDB({
    userId,
    type,
    originalName: validatedFile.originalName,
    checksum: validatedFile.checksum,
    size: validatedFile.size,
  });

  if (!inserted) {
    throw new Error(
      `[CORE - uploadReference]: Inserting a new Database Row for the uploaded referencence failed: ${validatedFile.originalName}`
    );
  }

  return inserted.id;
}

export async function uploadReference(
  userId: string,
  type: ReferenceUploadType,
  files: File[],
  metadata:
    | GenomeFastaMeta
    | GenomeAnnotationMeta
    | TdnaFastaMeta
) {
  const validator =
    type === "GENOME_ANNOTATION"
      ? validateAnnotationUploads
      : type === "TDNA_FASTA"
        ? validateTdnaUpload
        : validateGenomeUpload;
  const validatedFiles = await validator(files);

  for (const validatedFile of validatedFiles) {
    const uploadId = await startReferenceUpload({
      userId,
      type,
      validatedFile,
    });

    const storageAttemptResult: StoreFileResult = await storageProvider.storeFile({

      uploadType: referenceTypeToStorage[type],
      uploadId,
      userId,
      entityId: uploadId,
      originalFilename: validatedFile.originalName,
      source: {
        kind: "file",
        file: validatedFile.file,
        sizeBytes: validatedFile.size
      },

    })

    if (!storageAttemptResult.storedPath || !storageAttemptResult.checksum) {
      throw new Error(`[CORE - uploadReference]: Storage Layer failed after successful database row was inserted. referenceUpload ID: ${uploadId}, fileName: ${validatedFile.originalName}`)
    }

    await updateAfterReferenceUploadStoreDB({
      id: uploadId,
      storedPath: storageAttemptResult.storedPath
    });

    switch (type) {
      case "GENOME_FASTA":
        await finalizeReferenceUpload({
          type,
          uploadId,
          metadata: metadata as GenomeFastaFinalizeArgs["metadata"],
        });
        break;

      case "GENOME_ANNOTATION": {
        const annMeta = metadata as GenomeAnnotationMeta;

        if (!annMeta.assemblyId) {
          throw new Error("GENOME_ANNOTATION requires assemblyId");
        }

        await finalizeReferenceUpload({
          type,
          uploadId,
          metadata: annMeta,
        });
        await jobQueue.add(
          "index-genome-annotation",
          {
            annotationId: uploadId,
          },
          {
            attempts: 3,
            backoff: {
              type: "exponential",
              delay: 1000,
            },
          }
        );
        break;
      }

      case "TDNA_FASTA":
        await finalizeReferenceUpload({
          type,
          uploadId,
          metadata: metadata as TdnaFastaFinalizeArgs["metadata"],
        });
        break;
    }
  }
}
