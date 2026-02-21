import { db } from "@/src/lib/db";
import { projects, jobs, jobRuns, artifacts } from "@/src/db/schema";
import { eq, desc, sql } from "drizzle-orm";
import { RecentJobRow } from "@/src/lib/types/overview-page";

export async function getRecentJobsForUser(
  userId: string,
  { jobLimit = 25, offset = 0 }: { jobLimit?: number; offset?: number } = {}
): Promise<RecentJobRow[]> {
  // 1) fetch paginated jobs that belong to user's projects
  const jobRows = await db
    .select({
      id: jobs.id,
      sampleUploadId: jobs.sampleUploadId,
      projectId: jobs.projectId,
      tdnaAssemblyId: jobs.tdnaAssemblyId,
      genomeAssemblyId: jobs.genomeAssemblyId,
      annotationId: jobs.annotationId,
      parametersJson: jobs.parametersJson,
      priority: jobs.priority,
      createdAt: jobs.createdAt,
    })
    .from(jobs)
    .innerJoin(projects, eq(jobs.projectId, projects.id))
    .where(eq(projects.userId, userId))
    .orderBy(desc(jobs.createdAt))
    .limit(jobLimit)
    .offset(offset);

  if (jobRows.length === 0) return [];

  const jobIds = jobRows.map((j) => String(j.id));

  // 2) fetch latest run per job using a window expression; include artifacts count as correlated subquery
  // We compute rn = row_number() over (partition by job_id order by started_at desc)
  const runsRaw = await db.select({
    id: jobRuns.id,
    jobId: jobRuns.jobId,
    status: jobRuns.status,
    workerId: jobRuns.workerId,
    startedAt: jobRuns.startedAt,
    finishedAt: jobRuns.finishedAt,
    exitCode: jobRuns.exitCode,
    logPath: jobRuns.logPath,
    // window function for row number
    rn: sql`row_number() OVER (PARTITION BY ${jobRuns.jobId} ORDER BY ${jobRuns.startedAt} DESC NULLS LAST)`,
    // artifacts count for that run
    artifactsCount: sql<number>`coalesce((select count(*) from ${artifacts} a where a.job_run_id = ${jobRuns.id}), 0)`,
  })
    .from(jobRuns)
    // filter to only jobRuns for jobs we selected
    .where(sql`${jobRuns.jobId} = any(${jobIds})`)
    .orderBy(desc(jobRuns.startedAt)); // ordering helps produce stable window rows

  // 3) Keep only rn === 1 (latest run per job)
  const latestRunsByJob = new Map<string, any>();
  for (const r of runsRaw as any[]) {
    const rn = Number(r.rn ?? 0);
    if (rn === 1) {
      latestRunsByJob.set(String(r.jobId), r);
    }
  }

  // 4) Fetch project names for the projects referenced (to display project column)
  const projectIds = Array.from(new Set(jobRows.map((j) => String(j.projectId))));
  const projectRows = await db
    .select({ id: projects.id, name: projects.name })
    .from(projects)
    .where(sql`${projects.id} = any(${projectIds})`);

  const projectNameById = new Map<string, string>();
  for (const p of projectRows) {
    projectNameById.set(String(p.id), String(p.name));
  }

  // 5) Combine and normalize
  const result: RecentJobRow[] = jobRows.map((j) => {
    const jId = String(j.id);
    const run = latestRunsByJob.get(jId) ?? null;

    // normalize job timestamps
    const jobCreatedAt =
      j.createdAt instanceof Date ? j.createdAt.toISOString() : String(j.createdAt);

    let runStartedAt: string | null = null;
    let runFinishedAt: string | null = null;
    let runDurationSeconds: number | null = null;

    if (run) {
      const startedRaw = run.startedAt;
      const finishedRaw = run.finishedAt ?? null;
      runStartedAt =
        startedRaw instanceof Date ? startedRaw.toISOString() : (startedRaw == null ? null : String(startedRaw));
      runFinishedAt =
        finishedRaw instanceof Date ? finishedRaw.toISOString() : (finishedRaw == null ? null : String(finishedRaw));

      if (runStartedAt && runFinishedAt) {
        const s = new Date(runStartedAt).getTime();
        const f = new Date(runFinishedAt).getTime();
        if (!Number.isNaN(s) && !Number.isNaN(f) && f >= s) {
          runDurationSeconds = Math.round((f - s) / 1000);
        }
      }
    }

    return {
      jobId: jId,
      sampleUploadId: String(j.sampleUploadId),
      projectId: String(j.projectId),
      projectName: projectNameById.get(String(j.projectId)) ?? null,
      tdnaAssemblyId: j.tdnaAssemblyId ? String(j.tdnaAssemblyId) : null,
      genomeAssemblyId: j.genomeAssemblyId ? String(j.genomeAssemblyId) : null,
      annotationId: j.annotationId ? String(j.annotationId) : null,
      parametersJson: j.parametersJson ?? {},
      priority: Number(j.priority ?? 0),
      jobCreatedAt,

      runId: run ? String(run.id) : null,
      runStatus: run ? String(run.status) : null,
      runWorkerId: run ? String(run.workerId) : null,
      runStartedAt,
      runFinishedAt,
      runDurationSeconds,
      runExitCode: run && run.exitCode != null ? Number(run.exitCode) : null,
      runLogPath: run && run.logPath ? String(run.logPath) : null,
      runArtifactsCount: run ? Number(run.artifactsCount ?? 0) : 0,
    };
  });

  return result;
}
