import { validateGenomeUpload, validateAnnotationUploads } from "./validation";
import { finalizeReferenceUpload, updateAfterReferenceUploadStoreDB } from "@insertscout/db/operations/uploads";
import { jobQueue } from "@insertscout/queue";
import { storageProvider } from "@insertscout/storage";
import { insertReferenceUploadDB } from "@insertscout/db/operations/uploads";
const referenceTypeToStorage = {
    GENOME_FASTA: "genome",
    GENOME_ANNOTATION: "annotation",
    TDNA_FASTA: "tdna",
};
export async function uploadReference(userId, type, files, metadata) {
    const validator = type === "GENOME_ANNOTATION"
        ? validateAnnotationUploads
        : validateGenomeUpload;
    const validatedFiles = await validator(files);
    for (const validatedFile of validatedFiles) {
        const insertRowDBCall = await insertReferenceUploadDB({
            userId,
            type,
            originalName: validatedFile.originalName,
            checksum: validatedFile.checksum,
            size: validatedFile.size
        });
        if (!insertRowDBCall) {
            throw new Error(`[CORE - uploadReference]: Inserting a new Database Row for the uploaded referencence failed: ${validatedFile.originalName}`);
        }
        const storageAttemptResult = await storageProvider.storeFile({
            uploadType: referenceTypeToStorage[type],
            uploadId: insertRowDBCall.id,
            userId,
            entityId: insertRowDBCall.id,
            originalFilename: validatedFile.originalName,
            source: {
                kind: "file",
                file: validatedFile.file,
                sizeBytes: validatedFile.size
            },
        });
        if (!storageAttemptResult.storedPath || !storageAttemptResult.checksum) {
            throw new Error(`[CORE - uploadReference]: Storage Layer failed after successful database row was inserted. referenceUpload ID: ${insertRowDBCall.id}, fileName: ${validatedFile.originalName}`);
        }
        const postStorageDBCall = updateAfterReferenceUploadStoreDB({
            id: insertRowDBCall.id,
            storedPath: storageAttemptResult.storedPath
        });
        switch (type) {
            case "GENOME_FASTA":
                await finalizeReferenceUpload({
                    type,
                    uploadId: insertRowDBCall.id,
                    metadata: metadata,
                });
                break;
            case "GENOME_ANNOTATION": {
                const annMeta = metadata;
                if (!annMeta.assemblyId) {
                    throw new Error("GENOME_ANNOTATION requires assemblyId");
                }
                await finalizeReferenceUpload({
                    type,
                    uploadId: insertRowDBCall.id,
                    metadata: annMeta,
                });
                await jobQueue.add("index-genome-annotation", {
                    annotationId: insertRowDBCall.id,
                }, {
                    attempts: 3,
                    backoff: {
                        type: "exponential",
                        delay: 1000,
                    },
                });
                break;
            }
            case "TDNA_FASTA":
                await finalizeReferenceUpload({
                    type,
                    uploadId: insertRowDBCall.id,
                    metadata: metadata,
                });
                break;
        }
    }
}
