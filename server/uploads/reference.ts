import { db } from "@/lib/db";
import { referenceUploads } from "@/db/schema";
import { eq } from "drizzle-orm";
import { uploadFileBase } from "./base";
import {
  validateGenomeUpload,
  validateAnnotationUploads,
} from "server/uploads/validation";
import { finalizeReferenceUpload } from "./finalizeReferenceUpload";
import type { UploadType } from "@/lib/storage/types";
import type { ReferenceUploadType, GenomeFastaMeta, GenomeAnnotationMeta, TdnaFastaMeta } from "./types";

const referenceTypeToStorage: Record<
  ReferenceUploadType,
  UploadType
> = {
  GENOME_FASTA: "genome",
  GENOME_ANNOTATION: "annotation",
  TDNA_FASTA: "tdna",
};



/* =====================================================
   Implementation (general signature)
   ===================================================== */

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
      : validateGenomeUpload;

  return uploadFileBase({
    files,
    userId,
    validate: validator,
    storageNamespace: referenceTypeToStorage[type],

    insertRow: async ({ originalName, checksum, size }) => {
      const [row] = await db.insert(referenceUploads).values({
        userId,
        type, // DB enum value
        originalFilename: originalName,
        storedPath: "",
        checksum,
        fileSizeBytes: size,
        status: "UPLOADING",
        retentionExpiresAt: new Date(
          Date.now() + 30 * 24 * 60 * 60 * 1000
        ),
      }).returning();

      return { id: row.id };
    },

    updateAfterStore: async ({ id, storedPath }) => {
      await db.update(referenceUploads)
        .set({
          storedPath,
          status: "READY",
        })
        .where(eq(referenceUploads.id, id));
    },

    // finalize must pass the discriminant and the correct metadata shape
    finalize: async ({ id }) => {
      // runtime guard / validation for required fields:
      switch (type) {
        case "GENOME_FASTA": {
          // metadata is GenomeFastaMeta (no required special field)
          await finalizeReferenceUpload({
            type: "GENOME_FASTA",
            uploadId: id,
            metadata: metadata as GenomeFastaMeta,
          });
          break;
        }

        case "GENOME_ANNOTATION": {
          // ensure assemblyId present at runtime (compile-time enforced by overload)
          const annMeta = metadata as GenomeAnnotationMeta;
          if (!annMeta.assemblyId) {
            throw new Error("annotation uploads require assemblyId in metadata");
          }
          await finalizeReferenceUpload({
            type: "GENOME_ANNOTATION",
            uploadId: id,
            metadata: annMeta,
          });
          break;
        }

        case "TDNA_FASTA": {
          await finalizeReferenceUpload({
            type: "TDNA_FASTA",
            uploadId: id,
            metadata: metadata as TdnaFastaMeta,
          });
          break;
        }

        default:
          // Exhaustiveness guard (shouldn't happen)
          throw new Error(`Unhandled reference upload type: ${type}`);
      }
    },
  });
}
