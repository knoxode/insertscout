import { db } from "../../db";
import { genomeAnnotations } from "../../schema";
import { eq } from "drizzle-orm";
type AnnotationFormat = typeof genomeAnnotations.$inferInsert["format"];

/**
 * genome annotation updates
 */

export async function setIndexProcessing(annotationId: string) {
  await db
    .update(genomeAnnotations)
    .set({
      indexStatus: "RUNNING",
      indexStartedAt: new Date(),
      indexError: null,
    })
    .where(eq(genomeAnnotations.id, annotationId));
}

export async function setIndexCompleted(
  annotationId: string,
  indexPath: string
) {
  await db
    .update(genomeAnnotations)
    .set({
      indexStatus: "COMPLETED",
      indexPath,
      indexedAt: new Date(),
      indexError: null,
    })
    .where(eq(genomeAnnotations.id, annotationId));
}

export async function setIndexFailed(
  annotationId: string,
  errMsg: string
) {
  await db
    .update(genomeAnnotations)
    .set({
      indexStatus: "FAILED",
      indexError: errMsg,
    })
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
  format: AnnotationFormat
) {
  const updatedRows = await db
    .update(genomeAnnotations)
    .set({
      annotationPath,
      format,
    })
    .where(eq(genomeAnnotations.id, annotationId))
    .returning();

  return updatedRows[0] ?? null;
}
