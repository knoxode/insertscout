import { db } from "@/lib/db";
import { jobs, jobRuns, projects, artifacts } from "@/db/schema";
import { eq, and, or } from "drizzle-orm";
import type { ArtifactType } from "./dbHelpers/classifyArtifact";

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

    // 1️⃣ Mark run complete
    await tx.update(jobRuns)
      .set({
        status: "COMPLETED",
        finishedAt: now,
        exitCode: 0,
      })
      .where(eq(jobRuns.id, jobRunId));

    // 2️⃣ Mark job complete and get projectId
    const [job] = await tx.update(jobs)
      .set({
        status: "COMPLETED",
        finishedAt: now,
      })
      .where(eq(jobs.id, jobId))
      .returning({
        projectId: jobs.projectId,
      });

    const projectId = job.projectId;

    // 3️⃣ Check if any jobs still active
    const activeJob = await tx.query.jobs.findFirst({
      where: and(
        eq(jobs.projectId, projectId),
        or(
          eq(jobs.status, "PENDING"),
          eq(jobs.status, "RUNNING")
        )
      ),
    });

    if (activeJob) {
      return; // Still work remaining
    }

    // 4️⃣ If no active jobs remain, check for failures
    const failedJob = await tx.query.jobs.findFirst({
      where: and(
        eq(jobs.projectId, projectId),
        eq(jobs.status, "FAILED")
      ),
    });

    if (failedJob) {
      await tx.update(projects)
        .set({ status: "ANALYSIS_FAILED" })
        .where(eq(projects.id, projectId));
    } else {
      await tx.update(projects)
        .set({ status: "ANALYSIS_COMPLETE" })
        .where(eq(projects.id, projectId));
    }
  });
}

export async function markJobRunFailed({
  jobId,
  jobRunId,
  exitCode,
  errorMessage,
}: {
  jobId: string;
  jobRunId: string;
  exitCode?: number;
  errorMessage?: string;
}) {
  return db.transaction(async (tx) => {
    const now = new Date();

    // 1️⃣ Mark run failed
    await tx.update(jobRuns)
      .set({
        status: "FAILED",
        finishedAt: now,
        exitCode: exitCode ?? 1,
        errorMessage: errorMessage ?? null,
      })
      .where(eq(jobRuns.id, jobRunId));

    // 2️⃣ Mark job failed and retrieve projectId
    const [job] = await tx.update(jobs)
      .set({
        status: "FAILED",
        finishedAt: now,
      })
      .where(eq(jobs.id, jobId))
      .returning({
        projectId: jobs.projectId,
      });

    // 3️⃣ Immediately fail the project
    await tx.update(projects)
      .set({
        status: "ANALYSIS_FAILED",
      })
      .where(eq(projects.id, job.projectId));
  });
}

export async function insertArtifactsForRun({
  jobRunId,
  artifactList,
}: {
  jobRunId: string;
  artifactList: {
    type: ArtifactType;
    path: string;
    sizeBytes?: number;
  }[];
}) {
  if (artifactList.length === 0) return;

  await db.insert(artifacts).values(
    artifactList.map((a) => ({
      jobRunId,
      type: a.type,
      path: a.path,
      sizeBytes: a.sizeBytes ?? null,
    }))
  );
}
