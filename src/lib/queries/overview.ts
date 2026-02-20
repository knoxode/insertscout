import { db } from "@/src/lib/db";
import { projects, jobs, sampleUploads } from "@/src/db/schema";
import { eq, and, sql } from "drizzle-orm";
export type OverviewSummary = {
  runningJobs: number;
  queuedJobs: number;
  failedJobs: number;
  totalSamples: number;
}

export async function getOverviewSummary(userId: string): Promise<OverviewSummary> {
  // 1️⃣ Job counts grouped by status
  const jobStatusCounts = await db
    .select({
      status: jobs.status,
      count: sql<number>`count(${jobs.id})`,
    })
    .from(jobs)
    .innerJoin(projects, eq(jobs.projectId, projects.id))
    .where(eq(projects.userId, userId))
    .groupBy(jobs.status);

  // Convert to predictable object
  const summary = {
    running: 0,
    queued: 0,
    failed: 0,
  };

  for (const row of jobStatusCounts) {
    if (row.status === "RUNNING") summary.running = Number(row.count);
    if (row.status === "PENDING") summary.queued = Number(row.count);
    if (row.status === "FAILED") summary.failed = Number(row.count);
  }

  // 2️⃣ Total samples
  const totalSamplesResult = await db
    .select({
      count: sql<number>`count(${sampleUploads.id})`,
    })
    .from(sampleUploads)
    .where(eq(sampleUploads.userId, userId));

  const totalSamples = Number(totalSamplesResult[0]?.count ?? 0);

  return {
    runningJobs: summary.running,
    queuedJobs: summary.queued,
    failedJobs: summary.failed,
    totalSamples,
  };
}
