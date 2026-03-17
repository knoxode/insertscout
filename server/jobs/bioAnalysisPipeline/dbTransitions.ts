import { db } from "@/lib/db";
import { jobs, jobRuns, projects, artifacts } from "@/db/schema";
import { eq, and, or } from "drizzle-orm";
import type { ArtifactType, PublishedArtifact } from "./dbHelpers/classifyArtifact";

export async function startJobRun({
  jobId,
  workerId,
}: {
  jobId: string;
  workerId: string;
}) {
  return db.transaction(async (tx) => {

    const updated = await tx
      .update(jobs)
      .set({
        status: "RUNNING",
        startedAt: new Date(),
      })
      .where(
        and(
          eq(jobs.id, jobId),
          eq(jobs.status, "PENDING")
        )
      )
      .returning({ id: jobs.id });

    if (updated.length === 0) {
      return null;
    }

    const [run] = await tx
      .insert(jobRuns)
      .values({
        jobId,
        workerId,
        status: "RUNNING",
        startedAt: new Date(),
        heartbeatAt: new Date(),
      })
      .returning();

    return run;
  });
}


export async function loadJobExecutionContext(jobId: string) {
  const job = await db.query.jobs.findFirst({
    where: eq(jobs.id, jobId),
    with: {
      sampleUpload: true,
      genomeAssembly_genomeAssemblyId: true,
      genomeAssembly_tdnaAssemblyId: true,
      genomeAnnotation: true,
      project: true,
    },
  });

  if (!job) {
    throw new Error(`Job ${jobId} not found`);
  }

  if (!job.projectId) {
    throw new Error(`Job ${jobId} missing projectId`);
  }

  if (!job.project) {
    throw new Error(`Job ${jobId} missing project relation`);
  }

  if (!job.project.userId) {
    throw new Error(`Project ${job.projectId} missing userId`);
  }

  const hasTdna = Boolean(job.tdnaAssemblyId);
  if (hasTdna && !job.genomeAssembly_tdnaAssemblyId) {
    throw new Error(`Job ${jobId} has tdnaAssemblyId but no associated genomeAssembly`)
  }

  return {
    fastqPath: job.sampleUpload.storedPath,
    genomeFastaId: job.genomeAssembly_genomeAssemblyId.id,
    tdnaFastaId: hasTdna ? job.genomeAssembly_tdnaAssemblyId?.id ?? null : null,
    annotationId: job.genomeAnnotation?.id ?? null,
    genomeFastaPath: job.genomeAssembly_genomeAssemblyId.fastaPath,
    tdnaFastaPath: hasTdna ? job.genomeAssembly_tdnaAssemblyId?.fastaPath ?? null : null,
    annotationPath: job.genomeAnnotation?.annotationPath ?? null,
    hasTdna: hasTdna,
    projectId: job.projectId,
    userId: job.project?.userId,
    parameters: job.parametersJson,
  };
}


export async function markJobRunCompleted({
  jobId,
  jobRunId,
}: {
  jobId: string;
  jobRunId: string;
}) {
  return db.transaction(async (tx) => {
    const now = new Date();

    // 1️⃣ Mark run completed
    await tx.update(jobRuns)
      .set({
        status: "COMPLETED",
        finishedAt: now,
        exitCode: 0,
      })
      .where(eq(jobRuns.id, jobRunId));

    // 2️⃣ Mark job completed
    const [job] = await tx.update(jobs)
      .set({
        status: "COMPLETED",
        finishedAt: now,
      })
      .where(eq(jobs.id, jobId))
      .returning({ projectId: jobs.projectId });

    const projectId = job.projectId;

    // 3️⃣ Check for remaining active jobs
    const activeJob = await tx.query.jobs.findFirst({
      where: and(
        eq(jobs.projectId, projectId),
        or(
          eq(jobs.status, "PENDING"),
          eq(jobs.status, "RETRYING"),
          eq(jobs.status, "RUNNING"),
        ),
      ),
    });

    if (activeJob) return;

    // 4️⃣ If no active jobs remain, check for failures
    const failedJob = await tx.query.jobs.findFirst({
      where: and(
        eq(jobs.projectId, projectId),
        eq(jobs.status, "FAILED"),
      ),
    });

    if (failedJob) {
      await tx.update(projects)
        .set({
          status: "ANALYSIS_FAILED",
          failedAt: now,
        })
        .where(eq(projects.id, projectId));
    } else {
      await tx.update(projects)
        .set({
          status: "ANALYSIS_COMPLETE",
          completedAt: now,
        })
        .where(eq(projects.id, projectId));
    }
  });
}

export async function markJobRunFailed({
  jobId,
  jobRunId,
  exitCode,
  errorMessage,
  isFinalAttempt,
}: {
  jobId: string;
  jobRunId: string;
  exitCode?: number;
  errorMessage?: string;
  isFinalAttempt: boolean;
}) {
  return db.transaction(async (tx) => {
    const now = new Date();

    // 1️⃣ Mark this run failed (attempt-level)
    await tx.update(jobRuns)
      .set({
        status: "FAILED",
        finishedAt: now,
        exitCode: exitCode ?? 1,
        errorMessage: errorMessage ?? null,
      })
      .where(eq(jobRuns.id, jobRunId));

    if (!isFinalAttempt) {
      // 2️⃣ Logical job not failed yet — retry pending
      await tx.update(jobs)
        .set({
          status: "RETRYING",
          finishedAt: null, // clear terminal timestamp
        })
        .where(eq(jobs.id, jobId));

      return; // project state unchanged
    }

    // 3️⃣ Retry budget exhausted → job truly failed
    const [job] = await tx.update(jobs)
      .set({
        status: "FAILED",
        finishedAt: now,
      })
      .where(eq(jobs.id, jobId))
      .returning({ projectId: jobs.projectId });

    const projectId = job.projectId;

    // 4️⃣ Check if all jobs are terminal
    const activeJob = await tx.query.jobs.findFirst({
      where: and(
        eq(jobs.projectId, projectId),
        or(
          eq(jobs.status, "PENDING"),
          eq(jobs.status, "RUNNING"),
          eq(jobs.status, "RETRYING"),
        )
      ),
    });

    if (activeJob) {
      return;
    }

    // 5️⃣ At least one job FAILED → project fails
    await tx.update(projects)
      .set({
        status: "ANALYSIS_FAILED",
        failedAt: now,
      })
      .where(eq(projects.id, projectId));
  });
}

export async function insertArtifactsForRun({
  jobRunId,
  artifactList,
}: {
  jobRunId: string;
  artifactList: PublishedArtifact[];
}) {
  if (!artifactList.length) return;

  await db
    .delete(artifacts)
    .where(eq(artifacts.jobRunId, jobRunId));

  await db.insert(artifacts).values(
    artifactList.map((artifact) => ({
      jobRunId,
      type: artifact.type,
      path: artifact.path,
      sizeBytes: artifact.sizeBytes,
    }))
  );
}
