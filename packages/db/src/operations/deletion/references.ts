import { and, count, eq, inArray, isNull, or } from "drizzle-orm";
import { db } from "../../db";
import {
  genomeAnnotations,
  genomeAssemblies,
  jobs,
  projects,
  referenceUploads,
} from "../../schema";

/* =========================
   Types
   ========================= */

export type ReferenceUsage = {
  projectCount: number;
  jobCount: number;
};

export type DeletedReferenceFiles = {
  paths: string[];
  uploadIds: string[];
};

/* =========================
   Lookups (owner scoped, not already deleted)
   ========================= */

export async function findOwnedAssemblyForDeletion(
  assemblyId: string,
  userId: string,
) {
  const [row] = await db
    .select()
    .from(genomeAssemblies)
    .where(
      and(
        eq(genomeAssemblies.id, assemblyId),
        eq(genomeAssemblies.ownerUserId, userId),
        eq(genomeAssemblies.provenance, "USER"),
        isNull(genomeAssemblies.deletedAt),
      ),
    )
    .limit(1);

  return row ?? null;
}

export async function findOwnedAnnotationForDeletion(
  annotationId: string,
  userId: string,
) {
  const [row] = await db
    .select()
    .from(genomeAnnotations)
    .where(
      and(
        eq(genomeAnnotations.id, annotationId),
        eq(genomeAnnotations.ownerUserId, userId),
        eq(genomeAnnotations.provenance, "USER"),
        isNull(genomeAnnotations.deletedAt),
      ),
    )
    .limit(1);

  return row ?? null;
}

/* =========================
   Usage checks
   ========================= */

async function annotationIdsForAssembly(assemblyId: string) {
  const rows = await db
    .select({ id: genomeAnnotations.id })
    .from(genomeAnnotations)
    .where(eq(genomeAnnotations.assemblyId, assemblyId));

  return rows.map((row) => row.id);
}

export async function getAssemblyUsage(
  assemblyId: string,
): Promise<ReferenceUsage> {
  const annotationIds = await annotationIdsForAssembly(assemblyId);

  const projectConditions = [
    eq(projects.genomeAssemblyId, assemblyId),
    eq(projects.tdnaAssemblyId, assemblyId),
  ];

  const jobConditions = [
    eq(jobs.genomeAssemblyId, assemblyId),
    eq(jobs.tdnaAssemblyId, assemblyId),
  ];

  if (annotationIds.length > 0) {
    projectConditions.push(inArray(projects.annotationId, annotationIds));
    jobConditions.push(inArray(jobs.annotationId, annotationIds));
  }

  const [[projectTotal], [jobTotal]] = await Promise.all([
    db
      .select({ count: count() })
      .from(projects)
      .where(or(...projectConditions)),
    db
      .select({ count: count() })
      .from(jobs)
      .where(or(...jobConditions)),
  ]);

  return {
    projectCount: projectTotal?.count ?? 0,
    jobCount: jobTotal?.count ?? 0,
  };
}

export async function getAnnotationUsage(
  annotationId: string,
): Promise<ReferenceUsage> {
  const [[projectTotal], [jobTotal]] = await Promise.all([
    db
      .select({ count: count() })
      .from(projects)
      .where(eq(projects.annotationId, annotationId)),
    db
      .select({ count: count() })
      .from(jobs)
      .where(eq(jobs.annotationId, annotationId)),
  ]);

  return {
    projectCount: projectTotal?.count ?? 0,
    jobCount: jobTotal?.count ?? 0,
  };
}

/* =========================
   Soft delete (history still references the row)
   ========================= */

export async function softDeleteAssembly(assemblyId: string) {
  await db
    .update(genomeAssemblies)
    .set({ deletedAt: new Date() })
    .where(
      and(
        eq(genomeAssemblies.id, assemblyId),
        isNull(genomeAssemblies.deletedAt),
      ),
    );
}

export async function softDeleteAnnotation(annotationId: string) {
  await db
    .update(genomeAnnotations)
    .set({ deletedAt: new Date() })
    .where(
      and(
        eq(genomeAnnotations.id, annotationId),
        isNull(genomeAnnotations.deletedAt),
      ),
    );
}

/* =========================
   Hard delete (nothing references it)
   ========================= */

async function markUploadsDeleted(
  tx: Parameters<Parameters<typeof db.transaction>[0]>[0],
  uploadIds: (string | null)[],
) {
  const ids = uploadIds.filter((id): id is string => Boolean(id));

  if (ids.length === 0) return;

  await tx
    .update(referenceUploads)
    .set({ status: "DELETED", deletedAt: new Date() })
    .where(inArray(referenceUploads.id, ids));
}

export async function hardDeleteAssembly(
  assemblyId: string,
): Promise<DeletedReferenceFiles | null> {
  return db.transaction(async (tx) => {
    const [assembly] = await tx
      .select()
      .from(genomeAssemblies)
      .where(eq(genomeAssemblies.id, assemblyId))
      .limit(1);

    if (!assembly) return null;

    const annotations = await tx
      .select()
      .from(genomeAnnotations)
      .where(eq(genomeAnnotations.assemblyId, assemblyId));

    const paths = [
      assembly.fastaPath,
      assembly.indexPath,
      ...annotations.flatMap((annotation) => [
        annotation.annotationPath,
        annotation.indexPath,
      ]),
    ].filter((value): value is string => Boolean(value));

    const uploadIds = [
      assembly.sourceUploadId,
      ...annotations.map((annotation) => annotation.sourceUploadId),
    ];

    await tx
      .delete(genomeAssemblies)
      .where(eq(genomeAssemblies.id, assemblyId));

    await markUploadsDeleted(tx, uploadIds);

    return { paths, uploadIds: uploadIds.filter((id): id is string => Boolean(id)) };
  });
}

export async function hardDeleteAnnotation(
  annotationId: string,
): Promise<DeletedReferenceFiles | null> {
  return db.transaction(async (tx) => {
    const [annotation] = await tx
      .select()
      .from(genomeAnnotations)
      .where(eq(genomeAnnotations.id, annotationId))
      .limit(1);

    if (!annotation) return null;

    const paths = [annotation.annotationPath, annotation.indexPath].filter(
      (value): value is string => Boolean(value),
    );

    await tx
      .delete(genomeAnnotations)
      .where(eq(genomeAnnotations.id, annotationId));

    await markUploadsDeleted(tx, [annotation.sourceUploadId]);

    return {
      paths,
      uploadIds: annotation.sourceUploadId ? [annotation.sourceUploadId] : [],
    };
  });
}
