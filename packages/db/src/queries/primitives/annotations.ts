import { db } from "@insertscout/db";
import { genomeAnnotations } from "@insertscout/db/schema";
import { and, eq, or, isNull } from "drizzle-orm";

export async function getReferenceAnnotations(userId: string) {
  return db
    .select()
    .from(genomeAnnotations)
    .where(
      and(
        isNull(genomeAnnotations.deletedAt),
        or(
          eq(genomeAnnotations.ownerUserId, userId),
          eq(genomeAnnotations.scope, "GLOBAL")
        )
      )
    );
}

/**
 * Resolve an annotation path (original, bgzipped, or tabix index) to a row the
 * requesting user is allowed to read.
 */
export async function findReferenceAnnotationByPathUserValidated(
  storedPath: string,
  userId: string
) {
  const isTabixIndex = storedPath.endsWith(".gz.tbi");
  const isBgzip = storedPath.endsWith(".gz");
  const basePath = isTabixIndex
    ? storedPath.slice(0, -".gz.tbi".length)
    : isBgzip
      ? storedPath.slice(0, -".gz".length)
      : storedPath;

  const pathMatch =
    isTabixIndex || isBgzip
      ? or(
          eq(genomeAnnotations.annotationPath, storedPath),
          eq(genomeAnnotations.indexPath, storedPath),
          eq(genomeAnnotations.annotationPath, basePath)
        )
      : or(
          eq(genomeAnnotations.annotationPath, storedPath),
          eq(genomeAnnotations.indexPath, storedPath)
        );

  const [result] = await db
    .select({
      id: genomeAnnotations.id,
      annotationPath: genomeAnnotations.annotationPath,
      indexPath: genomeAnnotations.indexPath,
      ownerUserId: genomeAnnotations.ownerUserId,
      scope: genomeAnnotations.scope,
    })
    .from(genomeAnnotations)
    .where(
      and(
        pathMatch,
        or(
          eq(genomeAnnotations.ownerUserId, userId),
          eq(genomeAnnotations.scope, "GLOBAL")
        )
      )
    )
    .limit(1);

  return result;
}
