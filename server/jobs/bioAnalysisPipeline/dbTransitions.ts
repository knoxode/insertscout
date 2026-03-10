
import { db } from "@/lib/db";
import { jobs, jobRuns } from "@/db/schema";
import { eq, sql } from "drizzle-orm";
export async function claimNextJobRun(workerId: string) {
  return db.transaction(async (tx) => {

    // 1️⃣ Atomically select + lock + update a job
    const jobResult = await tx.execute<{ id: string }>(sql`
      UPDATE jobs
      SET status = 'RUNNING',
          started_at = now()
      WHERE id = (
        SELECT id
        FROM jobs
        WHERE status = 'PENDING'
        ORDER BY priority DESC, created_at ASC
        LIMIT 1
        FOR UPDATE SKIP LOCKED
      )
      RETURNING id
    `);

    const jobRow = jobResult.rows[0];
    if (!jobRow) return null;

    // 2️⃣ Insert job run entry
    const [run] = await tx
      .insert(jobRuns)
      .values({
        jobId: jobRow.id,
        workerId,
        status: "RUNNING",
        startedAt: new Date(),
        heartbeatAt: new Date(),
      })
      .returning();

    return {
      jobId: jobRow.id,
      jobRun: run,
    };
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
    },
  });

  if (!job) { throw new Error(`Job ${jobId} not found`); };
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

    await tx.update(jobRuns)
      .set({
        status: "COMPLETED",
        finishedAt: now,
        exitCode: 0,
      })
      .where(eq(jobRuns.id, jobRunId));

    await tx.update(jobs)
      .set({
        status: "COMPLETED",
        finishedAt: now,
      })
      .where(eq(jobs.id, jobId));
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

    await tx.update(jobRuns)
      .set({
        status: "FAILED",
        finishedAt: now,
        exitCode: exitCode ?? 1,
        errorMessage: errorMessage ?? null, // if column exists
      })
      .where(eq(jobRuns.id, jobRunId));

    await tx.update(jobs)
      .set({
        status: "FAILED",
        finishedAt: now,
      })
      .where(eq(jobs.id, jobId));
  });
}

