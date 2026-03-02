import { db } from "@/lib/db";
import { eq } from "drizzle-orm";
import { referenceUploads } from "@/db/schema";
import { uploadFileBase } from "./base";
import {
  validateGenomeUpload,
  validateAnnotationUploads,
} from "@/server/uploads/validation";
import { finalizeReferenceUpload } from "./finalizeReferenceUpload";
import type { UploadType } from "@/lib/storage/types";

/* -------------------------
   Types for upload metadata
   ------------------------- */

type GenomeFastaMeta = {
  name: string;
  version?: string;
  species?: string;
};

type TdnaFastaMeta = {
  name: string;
  version?: string;
  // no species
};

type GenomeAnnotationMeta = {
  name: string;
  version?: string;
  assemblyId: string;
};
// DB enum-derived type
export type ReferenceUploadType =
  typeof referenceUploads.$inferInsert["type"];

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

    insertRow: async ({ originalName, size }) => {
      const [row] = await db.insert(referenceUploads).values({
        userId,
        type, // DB enum value
        originalFilename: originalName,
        storedPath: "",
        fileSizeBytes: size,
        status: "UPLOADING",
        retentionExpiresAt: new Date(
          Date.now() + 30 * 24 * 60 * 60 * 1000
        ),
      }).returning();

      return { id: row.id };
    },

    updateAfterStore: async ({ id, storedPath, checksum }) => {
      await db.update(referenceUploads)
        .set({
          storedPath,
          checksum,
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

    revalidate:
      type === "GENOME_FASTA"
        ? "/references/genome"
        : type === "GENOME_ANNOTATION"
          ? "/references/annotation"
          : "/references/tdna",
  });
}
