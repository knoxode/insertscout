import { db } from "@/lib/db";
import { eq, and, isNull } from "drizzle-orm";
import { jobRuns } from "@/db";

export default async function getJobRunsForJob(jobId: string) {
  const rows = await db
    .select({ id: jobRuns.id })
    .from(jobRuns)
    .where(
      and(
        eq(jobRuns.jobId, jobId),
        isNull(jobRuns.deletedAt)
      )
    )
  return rows.map(r => r.id);

}
