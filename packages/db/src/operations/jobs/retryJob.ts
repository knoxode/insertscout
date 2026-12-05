import { eq } from "drizzle-orm";
import { db } from "../../db";
import { jobs, projects } from "../../schema";

/**
 * Reset a job so it can be picked up by the worker again.
 *
 * This clears the terminal timestamps and moves the owning project back to
 * ANALYSIS_RUNNING. The caller is responsible for enqueueing the actual job.
 */
export async function retryJobDB(jobId: string) {
  return db.transaction(async (tx) => {
    const [job] = await tx
      .update(jobs)
      .set({
        status: "PENDING",
        startedAt: null,
        finishedAt: null,
      })
      .where(eq(jobs.id, jobId))
      .returning({
        id: jobs.id,
        projectId: jobs.projectId,
      });

    if (!job) {
      throw new Error(`Job not found: ${jobId}`);
    }

    await tx
      .update(projects)
      .set({
        status: "ANALYSIS_RUNNING",
        failedAt: null,
        completedAt: null,
      })
      .where(eq(projects.id, job.projectId));

    return job;
  });
}
