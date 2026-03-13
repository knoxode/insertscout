import { db } from "@/lib/db";
import { genomeAnnotations } from "@/db/schema";
import type { GenomeAnnotationRow } from "server/queries/referenceAnnotationRows";
import { eq } from "drizzle-orm";

/**
 * small helpers to update the genome_annotations row
 */

export async function setIndexProcessing(annotationId: string) {
  return db.update(genomeAnnotations)
    .set({ indexStatus: "RUNNING", indexStartedAt: new Date(), indexError: null })
    .where(eq(genomeAnnotations.id, annotationId));
}

export async function setIndexCompleted(annotationId: string, indexPath: string) {
  return db.update(genomeAnnotations)
    .set({ indexStatus: "COMPLETED", indexPath, indexedAt: new Date(), indexError: null })
    .where(eq(genomeAnnotations.id, annotationId));
}

export async function setIndexFailed(annotationId: string, errMsg: string) {
  return db.update(genomeAnnotations)
    .set({ indexStatus: "FAILED", indexError: errMsg })
    .where(eq(genomeAnnotations.id, annotationId));
}

export async function loadAnnotation(annotationId: string) {
  return db.query.genomeAnnotations.findFirst({
    where: eq(genomeAnnotations.id, annotationId),
  });
}

export async function updateAnnotationPath(
  annotationId: string,
  annotationPath: string,
  format: GenomeAnnotationRow["format"]
) {
  return db.transaction(async (tx) => {
    const updatedRows = await tx
      .update(genomeAnnotations)
      .set({
        annotationPath,
        format,
      })
      .where(eq(genomeAnnotations.id, annotationId))
      .returning();

    const updated = updatedRows[0];
    if (!updated) {
      throw new Error(`Annotation ${annotationId} not found`);
    }

    return updated;
  });
}
