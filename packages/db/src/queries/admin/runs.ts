import { and, desc, eq, ilike, or, sql } from "drizzle-orm";
import { db } from "../../db";
import {
  artifacts,
  combinedFastaCache,
  jobRuns,
  jobRunStatus,
  jobs,
  projects,
  sampleUploads,
  user,
} from "../../schema";

type JobRunStatus = (typeof jobRunStatus.enumValues)[number];

export type AdminRunRow = {
  id: string;
  jobId: string;
  status: JobRunStatus;
  workerId: string;
  startedAt: Date;
  finishedAt: Date | null;
  heartbeatAt: Date;
  errorMessage: string | null;
  exitCode: number | null;
  logPath: string | null;
  projectId: string;
  projectName: string;
  userId: string;
  userName: string;
  userEmail: string;
  sampleName: string;
  jobStatus: string;
  artifactCount: number;
};

type AdminRunsOptions = {
  page?: number;
  pageSize?: number;
  status?: JobRunStatus;
  search?: string;
  userId?: string;
  projectId?: string;
};

export async function getAdminJobRuns({
  page = 1,
  pageSize = 25,
  status,
  search = "",
  userId,
  projectId,
}: AdminRunsOptions = {}) {
  const offset = (page - 1) * pageSize;
  const filters = [
    status ? eq(jobRuns.status, status) : undefined,
    userId ? eq(projects.userId, userId) : undefined,
    projectId ? eq(jobs.projectId, projectId) : undefined,
    search
      ? or(
          ilike(user.name, `%${search}%`),
          ilike(user.email, `%${search}%`),
          ilike(projects.name, `%${search}%`),
          ilike(sampleUploads.originalFilename, `%${search}%`),
        )
      : undefined,
  ].filter((filter): filter is NonNullable<typeof filter> => Boolean(filter));

  const where = filters.length > 0 ? and(...filters) : undefined;

  const [rows, total] = await Promise.all([
    db
      .select({
        id: jobRuns.id,
        jobId: jobRuns.jobId,
        status: jobRuns.status,
        workerId: jobRuns.workerId,
        startedAt: jobRuns.startedAt,
        finishedAt: jobRuns.finishedAt,
        heartbeatAt: jobRuns.heartbeatAt,
        errorMessage: jobRuns.errorMessage,
        exitCode: jobRuns.exitCode,
        logPath: jobRuns.logPath,
        projectId: projects.id,
        projectName: projects.name,
        userId: user.id,
        userName: user.name,
        userEmail: user.email,
        sampleName: sampleUploads.originalFilename,
        jobStatus: jobs.status,
        artifactCount: sql<number>`count(distinct ${artifacts.id})`,
      })
      .from(jobRuns)
      .innerJoin(jobs, eq(jobRuns.jobId, jobs.id))
      .innerJoin(projects, eq(jobs.projectId, projects.id))
      .innerJoin(user, eq(projects.userId, user.id))
      .innerJoin(sampleUploads, eq(jobs.sampleUploadId, sampleUploads.id))
      .leftJoin(artifacts, eq(artifacts.jobRunId, jobRuns.id))
      .where(where)
      .groupBy(
        jobRuns.id,
        jobs.id,
        projects.id,
        user.id,
        sampleUploads.id,
      )
      .orderBy(desc(jobRuns.startedAt))
      .limit(pageSize)
      .offset(offset),
    db
      .select({ count: sql<number>`count(*)` })
      .from(jobRuns)
      .innerJoin(jobs, eq(jobRuns.jobId, jobs.id))
      .innerJoin(projects, eq(jobs.projectId, projects.id))
      .innerJoin(user, eq(projects.userId, user.id))
      .innerJoin(sampleUploads, eq(jobs.sampleUploadId, sampleUploads.id))
      .where(where),
  ]);

  return {
    rows: rows.map((row) => ({
      ...row,
      artifactCount: Number(row.artifactCount),
    })),
    totalCount: Number(total[0]?.count ?? 0),
    page,
    pageSize,
  };
}

export async function getAdminJobRunDetail(runId: string) {
  const [run] = await db
    .select({
      id: jobRuns.id,
      jobId: jobRuns.jobId,
      status: jobRuns.status,
      workerId: jobRuns.workerId,
      startedAt: jobRuns.startedAt,
      finishedAt: jobRuns.finishedAt,
      heartbeatAt: jobRuns.heartbeatAt,
      errorMessage: jobRuns.errorMessage,
      exitCode: jobRuns.exitCode,
      logPath: jobRuns.logPath,
      projectId: projects.id,
      projectName: projects.name,
      userId: user.id,
      userName: user.name,
      userEmail: user.email,
      sampleName: sampleUploads.originalFilename,
      jobStatus: jobs.status,
      jobParameters: jobs.parametersJson,
      genomeAssemblyId: jobs.genomeAssemblyId,
      tdnaAssemblyId: jobs.tdnaAssemblyId,
      annotationId: jobs.annotationId,
    })
    .from(jobRuns)
    .innerJoin(jobs, eq(jobRuns.jobId, jobs.id))
    .innerJoin(projects, eq(jobs.projectId, projects.id))
    .innerJoin(user, eq(projects.userId, user.id))
    .innerJoin(sampleUploads, eq(jobs.sampleUploadId, sampleUploads.id))
    .where(eq(jobRuns.id, runId))
    .limit(1);

  if (!run) return null;

  const runArtifacts = await db
    .select()
    .from(artifacts)
    .where(eq(artifacts.jobRunId, runId))
    .orderBy(desc(artifacts.createdAt));

  return { ...run, artifacts: runArtifacts };
}

export async function getFailedJobsForCombinedReference(
  combinedReferenceId: string,
) {
  const reference = await db.query.combinedFastaCache.findFirst({
    where: eq(combinedFastaCache.id, combinedReferenceId),
  });

  if (!reference) return [];

  const rows = await db
    .selectDistinct({ jobId: jobs.id })
    .from(jobs)
    .innerJoin(jobRuns, eq(jobRuns.jobId, jobs.id))
    .where(
      and(
        eq(jobs.genomeAssemblyId, reference.genomeAssemblyId),
        eq(jobs.tdnaAssemblyId, reference.plasmidAssemblyId),
        eq(jobRuns.status, "FAILED"),
        or(eq(jobs.status, "RETRYING"), eq(jobs.status, "FAILED")),
      ),
    );

  return rows.map((row) => row.jobId);
}

export async function getCombinedReferenceForRun(runId: string) {
  const [row] = await db
    .select({
      id: combinedFastaCache.id,
      status: combinedFastaCache.status,
      fastaPath: combinedFastaCache.fastaPath,
      fastaIndexPath: combinedFastaCache.fastaIndexPath,
      createdAt: combinedFastaCache.createdAt,
      genomeAssemblyId: combinedFastaCache.genomeAssemblyId,
      plasmidAssemblyId: combinedFastaCache.plasmidAssemblyId,
    })
    .from(jobRuns)
    .innerJoin(jobs, eq(jobRuns.jobId, jobs.id))
    .innerJoin(
      combinedFastaCache,
      and(
        eq(combinedFastaCache.genomeAssemblyId, jobs.genomeAssemblyId),
        eq(combinedFastaCache.plasmidAssemblyId, jobs.tdnaAssemblyId),
      ),
    )
    .where(eq(jobRuns.id, runId))
    .limit(1);

  return row ?? null;
}
