"use server";

import { db } from "./../../db";
import {
  genomeAssemblies,
  genomeAnnotations,
  referenceUploads,
} from "./../../schema";
import { eq } from "drizzle-orm";
import type { GenomeFastaFinalizeArgs, GenomeAnnotationFinalizeArgs, TdnaFastaFinalizeArgs, FinalizeReferenceArgs } from "./types";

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

  if (!upload.checksum) {
    throw new Error("Upload missing checksum");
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
    checksum: upload.checksum,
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

  if (!upload.checksum) {
    throw new Error("Upload missing checksum.");
  }

  const annotation: typeof genomeAnnotations.$inferInsert = {
    sourceUploadId: upload.id,
    assemblyId: metadata.assemblyId,
    name: metadata.name,
    version: metadata.version ?? null,
    format: inferAnnotationFormat(upload.originalFilename),
    annotationPath: upload.storedPath,
    checksum: upload.checksum,
    provenance: "USER",
    scope: "PRIVATE",
    ownerUserId: upload.userId,
  };

  await db.insert(genomeAnnotations).values(annotation);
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
