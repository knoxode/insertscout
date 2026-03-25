"use server";
import { db } from "./../../db";
import { genomeAssemblies, genomeAnnotations, referenceUploads, } from "./../../schema";
import { eq } from "drizzle-orm";
/* ============================================================
   Assembly Creation
   ============================================================ */
async function createAssemblyFromUpload(upload, metadata, kind) {
    if (!upload.storedPath) {
        throw new Error("Upload missing storedPath.");
    }
    if (!upload.checksum) {
        throw new Error("Upload missing checksum");
    }
    const assembly = {
        sourceUploadId: upload.id,
        name: metadata.name,
        version: metadata.version ?? "v1",
        species: kind === "GENOME"
            ? metadata.species ?? null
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
async function createGenomeAnnotationFromUpload(upload, metadata) {
    if (!upload.storedPath) {
        throw new Error("Upload missing storedPath.");
    }
    if (!upload.checksum) {
        throw new Error("Upload missing checksum.");
    }
    const annotation = {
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
function inferAnnotationFormat(filename) {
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
export async function finalizeReferenceUpload(args) {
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
            await createAssemblyFromUpload(upload, args.metadata, "GENOME");
            break;
        case "TDNA_FASTA":
            await createAssemblyFromUpload(upload, args.metadata, "TDNA");
            break;
        case "GENOME_ANNOTATION":
            await createGenomeAnnotationFromUpload(upload, args.metadata);
            break;
    }
}
