import { db } from "../../db";
import { genomeAnnotations } from "../../schema";
import { eq } from "drizzle-orm";
/**
 * genome annotation updates
 */
export async function setIndexProcessing(annotationId) {
    await db
        .update(genomeAnnotations)
        .set({
        indexStatus: "RUNNING",
        indexStartedAt: new Date(),
        indexError: null,
    })
        .where(eq(genomeAnnotations.id, annotationId));
}
export async function setIndexCompleted(annotationId, indexPath) {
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
export async function setIndexFailed(annotationId, errMsg) {
    await db
        .update(genomeAnnotations)
        .set({
        indexStatus: "FAILED",
        indexError: errMsg,
    })
        .where(eq(genomeAnnotations.id, annotationId));
}
export async function loadAnnotation(annotationId) {
    return db.query.genomeAnnotations.findFirst({
        where: eq(genomeAnnotations.id, annotationId),
    });
}
export async function updateAnnotationPath(annotationId, annotationPath, format) {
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
