import { db } from "../../db";
import { jobs, jobRuns, projects } from "../../schema";
import { eq, and, or } from "drizzle-orm";

type MarkJobRunCompletedResult =
  | { projectId: string; userId: string; status: "STILL_RUNNING" }
  | { projectId: string; userId: string; status: "ANALYSIS_FAILED" }
  | { projectId: string; userId: string; status: "ANALYSIS_COMPLETE" };

export async function markJobRunCompleted({
  jobId,
  jobRunId,
}: {
  jobId: string;
  jobRunId: string;
}): Promise<MarkJobRunCompletedResult> {
  return db.transaction(async (tx) => {
    const now = new Date();

    await tx
      .update(jobRuns)
      .set({
        status: "COMPLETED",
        finishedAt: now,
        exitCode: 0,
      })
      .where(eq(jobRuns.id, jobRunId));

    const [job] = await tx
      .update(jobs)
      .set({
        status: "COMPLETED",
        finishedAt: now,
      })
      .where(eq(jobs.id, jobId))
      .returning({ projectId: jobs.projectId });

    if (!job) {
      throw new Error(`[DB: markJobRunCompleted] Job not found: ${jobId}`);
    }

    const projectId = job.projectId;

    const project = await tx.query.projects.findFirst({
      where: eq(projects.id, projectId),
      columns: {
        id: true,
        userId: true,
      },
    });

    if (!project) {
      throw new Error(
        `[DB: markJobRunCompleted] Project not found: ${projectId}`,
      );
    }

    const userId = project.userId;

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

    if (activeJob) {
      return {
        projectId,
        userId,
        status: "STILL_RUNNING",
      };
    }

    const failedJob = await tx.query.jobs.findFirst({
      where: and(eq(jobs.projectId, projectId), eq(jobs.status, "FAILED")),
    });

    if (failedJob) {
      await tx
        .update(projects)
        .set({
          status: "ANALYSIS_FAILED",
          failedAt: now,
        })
        .where(eq(projects.id, projectId));

      return {
        projectId,
        userId,
        status: "ANALYSIS_FAILED",
      };
    }

    await tx
      .update(projects)
      .set({
        status: "ANALYSIS_COMPLETE",
        completedAt: now,
      })
      .where(eq(projects.id, projectId));

    return {
      projectId,
      userId,
      status: "ANALYSIS_COMPLETE",
    };
  });
}
