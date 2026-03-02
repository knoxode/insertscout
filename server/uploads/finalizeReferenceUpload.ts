"use server";

import { db } from "@/lib/db";
import {
  genomeAssemblies,
  genomeAnnotations,
  referenceUploads,
} from "@/db/schema";
import { eq } from "drizzle-orm";

/* ============================================================
   Discriminated Union for Finalization Arguments
   ============================================================ */

type GenomeFastaFinalizeArgs = {
  type: "GENOME_FASTA";
  uploadId: string;
  metadata: {
    name: string;
    version?: string;
    species?: string;
  };
};

type GenomeAnnotationFinalizeArgs = {
  type: "GENOME_ANNOTATION";
  uploadId: string;
  metadata: {
    name: string;
    version?: string;
    assemblyId: string;
  };
};

type TdnaFastaFinalizeArgs = {
  type: "TDNA_FASTA";
  uploadId: string;
  metadata: {
    name: string;
    version?: string;
  };
};

export type FinalizeReferenceArgs =
  | GenomeFastaFinalizeArgs
  | GenomeAnnotationFinalizeArgs
  | TdnaFastaFinalizeArgs;
/* ============================================================
   Assembly Creation
   ============================================================ */

async function createAssemblyFromUpload(
  upload: typeof referenceUploads.$inferSelect,
  metadata:
    | GenomeFastaFinalizeArgs["metadata"]
    | TdnaFastaFinalizeArgs["metadata"],
  kind: "GENOME" | "TDNA"
) {
  if (!upload.storedPath) {
    throw new Error("Upload missing storedPath.");
  }

  const assembly: typeof genomeAssemblies.$inferInsert = {
    sourceUploadId: upload.id,
    name: metadata.name,
    version: metadata.version ?? "v1",
    species:
      kind === "GENOME"
        ? (metadata as GenomeFastaFinalizeArgs["metadata"]).species ?? null
        : null, // ← forced null for TDNA
    kind,
    provenance: "USER",
    scope: "PRIVATE",
    ownerUserId: upload.userId,
    fastaPath: upload.storedPath,
    checksum: upload.checksum ?? null,
  };

  await db.insert(genomeAssemblies).values(assembly);
}

/* ============================================================
   Annotation Creation
   ============================================================ */

async function createGenomeAnnotationFromUpload(
  upload: typeof referenceUploads.$inferSelect,
  metadata: GenomeAnnotationFinalizeArgs["metadata"]
) {
  if (!upload.storedPath) {
    throw new Error("Upload missing storedPath.");
  }

  const annotation: typeof genomeAnnotations.$inferInsert = {
    sourceUploadId: upload.id,
    assemblyId: metadata.assemblyId,
    name: metadata.name,
    version: metadata.version ?? null,
    format: inferAnnotationFormat(upload.originalFilename),
    annotationPath: upload.storedPath,
    checksum: upload.checksum ?? null,
    provenance: "USER",
    scope: "PRIVATE",
    ownerUserId: upload.userId,
  };

  await db.insert(genomeAnnotations).values(annotation);
}

/* ============================================================
   TDNA Creation (placeholder)
   ============================================================ */

async function createTdnaFromUpload(
  upload: typeof referenceUploads.$inferSelect,
  metadata: TdnaFastaFinalizeArgs["metadata"]
) {
  if (!upload.storedPath) {
    throw new Error("Upload missing storedPath.");
  }

  // Example skeleton:
  /*
  await db.insert(tdnaConstructs).values({
    sourceUploadId: upload.id,
    constructId: metadata.constructId,
    name: metadata.name,
    version: metadata.version ?? null,
    fastaPath: upload.storedPath,
    checksum: upload.checksum ?? null,
    provenance: "USER",
    scope: "PRIVATE",
    ownerUserId: upload.userId,
  });
  */
}

/* ============================================================
   Format Inference
   ============================================================ */

function inferAnnotationFormat(filename: string) {
  if (filename.endsWith(".gff") || filename.endsWith(".gff3")) {
    return "GFF3";
  }

  if (filename.endsWith(".gtf")) {
    return "GTF";
  }

  throw new Error("Unsupported annotation format.");
}

/* ============================================================
   Main Finalizer
   ============================================================ */

export async function finalizeReferenceUpload(
  args: FinalizeReferenceArgs
) {
  const [upload] = await db
    .select()
    .from(referenceUploads)
    .where(eq(referenceUploads.id, args.uploadId))
    .limit(1);

  if (!upload) {
    throw new Error("Reference upload not found.");
  }

  if (upload.type !== args.type) {
    throw new Error("Upload type mismatch.");
  }

  switch (args.type) {
    case "GENOME_FASTA":
      await createAssemblyFromUpload(
        upload,
        args.metadata,
        "GENOME"
      );
      break;

    case "TDNA_FASTA":
      await createAssemblyFromUpload(
        upload,
        args.metadata,
        "TDNA"
      );
      break;

    case "GENOME_ANNOTATION":
      await createGenomeAnnotationFromUpload(upload, args.metadata);
      break;
  }
}
