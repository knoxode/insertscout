import { db } from "@/lib/db";
import {
  projects,
  jobs,
  jobRuns,
  artifacts,
  sampleUploads,
} from "@/db/schema";
import { eq, sql } from "drizzle-orm";
import { RecentJobRow } from "@/lib/types/overview-page";

export async function getRecentJobsForUser(
  userId: string,
  { jobLimit = 10, offset = 0 }: { jobLimit?: number; offset?: number } = {}
): Promise<{ rows: RecentJobRow[]; totalCount: number }> {
  // 1️⃣ Total count
  const totalCountResult = await db
    .select({ count: sql<number>`count(*)` })
    .from(jobs)
    .innerJoin(projects, eq(jobs.projectId, projects.id))
    .where(eq(projects.userId, userId));

  const totalCount = Number(totalCountResult[0]?.count ?? 0);

  if (totalCount === 0) {
    return { rows: [], totalCount: 0 };
  }

  // 2️⃣ Main query
  const rowsRaw = await db.execute(sql`
    WITH paginated_jobs AS (
      SELECT j.*
      FROM ${jobs} j
      INNER JOIN ${projects} p ON j.project_id = p.id
      WHERE p.user_id = ${userId}
      ORDER BY j.created_at DESC
      LIMIT ${jobLimit}
      OFFSET ${offset}
    ),
    latest_runs AS (
      SELECT
        jr.*,
        row_number() OVER (
          PARTITION BY jr.job_id
          ORDER BY jr.started_at DESC NULLS LAST
        ) as rn
      FROM ${jobRuns} jr
      WHERE jr.job_id IN (SELECT id FROM paginated_jobs)
    ),
    artifact_counts AS (
      SELECT
        a.job_run_id,
        count(*)::int as artifact_count
      FROM ${artifacts} a
      GROUP BY a.job_run_id
    )
    SELECT
      j.id as job_id,
      su.original_filename as sample_name,
      p.name as project_name,

      lr.status as run_status,
      lr.started_at as run_started_at,
      lr.finished_at as run_finished_at,

      CASE
        WHEN lr.started_at IS NOT NULL AND lr.finished_at IS NOT NULL
        THEN EXTRACT(EPOCH FROM (lr.finished_at - lr.started_at))::int
        ELSE NULL
      END as run_duration_seconds,

      COALESCE(ac.artifact_count, 0) as run_artifacts_count

    FROM paginated_jobs j
    INNER JOIN ${projects} p ON j.project_id = p.id
    INNER JOIN ${sampleUploads} su ON j.sample_upload_id = su.id

    LEFT JOIN latest_runs lr
      ON lr.job_id = j.id AND lr.rn = 1

    LEFT JOIN artifact_counts ac
      ON ac.job_run_id = lr.id

    ORDER BY j.created_at DESC
  `);

  const rows: RecentJobRow[] = rowsRaw.rows.map((r: any) => ({
    jobId: String(r.job_id),
    sampleName: String(r.sample_name),
    projectName: String(r.project_name),
    runStatus: r.run_status ?? null,
    runStartedAt: r.run_started_at
      ? new Date(r.run_started_at).toISOString()
      : null,
    runFinishedAt: r.run_finished_at
      ? new Date(r.run_finished_at).toISOString()
      : null,
    runDurationSeconds:
      r.run_duration_seconds != null
        ? Number(r.run_duration_seconds)
        : null,
    runArtifactsCount: Number(r.run_artifacts_count ?? 0),
  }));

  return { rows, totalCount };
}
