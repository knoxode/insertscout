import { sql } from "drizzle-orm";
import { db } from "../../db";
import { artifacts, jobRuns, jobs, projects, user } from "../../schema";

export async function getAdminOverview() {
  const [userCount, projectCount, jobCount, runCount, artifactCount] =
    await Promise.all([
      db.select({ count: sql<number>`count(*)` }).from(user),
      db.select({ count: sql<number>`count(*)` }).from(projects),
      db.select({ count: sql<number>`count(*)` }).from(jobs),
      db.select({ count: sql<number>`count(*)` }).from(jobRuns),
      db.select({ count: sql<number>`count(*)` }).from(artifacts),
    ]);

  const [jobsByStatus, runsByStatus] = await Promise.all([
    db
      .select({ status: jobs.status, count: sql<number>`count(*)` })
      .from(jobs)
      .groupBy(jobs.status),
    db
      .select({ status: jobRuns.status, count: sql<number>`count(*)` })
      .from(jobRuns)
      .groupBy(jobRuns.status),
  ]);

  return {
    counts: {
      users: Number(userCount[0]?.count ?? 0),
      projects: Number(projectCount[0]?.count ?? 0),
      jobs: Number(jobCount[0]?.count ?? 0),
      runs: Number(runCount[0]?.count ?? 0),
      artifacts: Number(artifactCount[0]?.count ?? 0),
    },
    jobsByStatus: jobsByStatus.map((row) => ({
      status: row.status,
      count: Number(row.count),
    })),
    runsByStatus: runsByStatus.map((row) => ({
      status: row.status,
      count: Number(row.count),
    })),
  };
}
