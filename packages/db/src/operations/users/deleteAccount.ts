import { eq, inArray, or } from "drizzle-orm";
import { db } from "../../db";
import {
  artifacts,
  genomeAnnotations,
  genomeAssemblies,
  jobRuns,
  jobs,
  projects,
  referenceUploads,
  sampleUploads,
  user,
} from "../../schema";

export type AccountDeletionResult = {
  storedPaths: string[];
};

function unique(values: (string | null | undefined)[]) {
  return [...new Set(values.filter((value): value is string => Boolean(value)))];
}

/**
 * Remove everything owned by the account: projects, samples, jobs, artifacts,
 * reference rows and the user row itself.
 *
 * Must run in FK-safe order because several of the relationships do not
 * cascade (jobs -> projects, job_runs -> jobs, artifacts -> job_runs).
 */
export async function deleteAccountData(
  userId: string
): Promise<AccountDeletionResult> {
  return db.transaction(async (tx) => {
    const projectRows = await tx
      .select({ id: projects.id })
      .from(projects)
      .where(eq(projects.userId, userId));

    const sampleRows = await tx
      .select({ id: sampleUploads.id, storedPath: sampleUploads.storedPath })
      .from(sampleUploads)
      .where(eq(sampleUploads.userId, userId));

    const projectIds = projectRows.map((row) => row.id);
    const sampleIds = sampleRows.map((row) => row.id);

    const jobConditions = [];

    if (projectIds.length > 0) {
      jobConditions.push(inArray(jobs.projectId, projectIds));
    }

    if (sampleIds.length > 0) {
      jobConditions.push(inArray(jobs.sampleUploadId, sampleIds));
    }

    const jobRows =
      jobConditions.length > 0
        ? await tx
            .select({ id: jobs.id })
            .from(jobs)
            .where(or(...jobConditions))
        : [];

    const jobIds = jobRows.map((row) => row.id);

    const runRows =
      jobIds.length > 0
        ? await tx
            .select({ id: jobRuns.id, logPath: jobRuns.logPath })
            .from(jobRuns)
            .where(inArray(jobRuns.jobId, jobIds))
        : [];

    const runIds = runRows.map((row) => row.id);

    const artifactRows =
      runIds.length > 0
        ? await tx
            .select({ path: artifacts.path })
            .from(artifacts)
            .where(inArray(artifacts.jobRunId, runIds))
        : [];

    const assemblyRows = await tx
      .select({
        id: genomeAssemblies.id,
        fastaPath: genomeAssemblies.fastaPath,
        indexPath: genomeAssemblies.indexPath,
      })
      .from(genomeAssemblies)
      .where(eq(genomeAssemblies.ownerUserId, userId));

    const annotationRows = await tx
      .select({
        id: genomeAnnotations.id,
        annotationPath: genomeAnnotations.annotationPath,
        indexPath: genomeAnnotations.indexPath,
      })
      .from(genomeAnnotations)
      .where(eq(genomeAnnotations.ownerUserId, userId));

    const uploadRows = await tx
      .select({ storedPath: referenceUploads.storedPath })
      .from(referenceUploads)
      .where(eq(referenceUploads.userId, userId));

    const storedPaths = unique([
      ...sampleRows.map((row) => row.storedPath),
      ...runRows.map((row) => row.logPath),
      ...artifactRows.map((row) => row.path),
      ...assemblyRows.flatMap((row) => [row.fastaPath, row.indexPath]),
      ...annotationRows.flatMap((row) => [
        row.annotationPath,
        row.indexPath,
      ]),
      ...uploadRows.map((row) => row.storedPath),
    ]);

    if (runIds.length > 0) {
      await tx.delete(artifacts).where(inArray(artifacts.jobRunId, runIds));
      await tx.delete(jobRuns).where(inArray(jobRuns.id, runIds));
    }

    if (jobIds.length > 0) {
      await tx.delete(jobs).where(inArray(jobs.id, jobIds));
    }

    if (sampleIds.length > 0) {
      await tx
        .delete(sampleUploads)
        .where(inArray(sampleUploads.id, sampleIds));
    }

    if (projectIds.length > 0) {
      await tx.delete(projects).where(inArray(projects.id, projectIds));
    }

    // Deleting an assembly cascades its annotations.
    if (assemblyRows.length > 0) {
      await tx
        .delete(genomeAssemblies)
        .where(inArray(genomeAssemblies.id, assemblyRows.map((r) => r.id)));
    }

    if (annotationRows.length > 0) {
      await tx
        .delete(genomeAnnotations)
        .where(inArray(genomeAnnotations.id, annotationRows.map((r) => r.id)));
    }

    if (uploadRows.length > 0) {
      await tx
        .delete(referenceUploads)
        .where(eq(referenceUploads.userId, userId));
    }

    await tx.delete(user).where(eq(user.id, userId));

    return { storedPaths };
  });
}
