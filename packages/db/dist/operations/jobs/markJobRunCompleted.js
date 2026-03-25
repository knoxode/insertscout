import { db } from "../../db";
import { jobs, jobRuns, projects } from "../../schema";
import { eq, and, or } from "drizzle-orm";
export async function markJobRunCompleted({ jobId, jobRunId, }) {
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
        if (!job) {
            throw new Error(`[DB: markJobRunCompleted] Job not found: ${jobId}`);
        }
        const projectId = job.projectId;
        // 3️⃣ Check for remaining active jobs
        const activeJob = await tx.query.jobs.findFirst({
            where: and(eq(jobs.projectId, projectId), or(eq(jobs.status, "PENDING"), eq(jobs.status, "RETRYING"), eq(jobs.status, "RUNNING"))),
        });
        if (activeJob)
            return;
        // 4️⃣ If no active jobs remain, check for failures
        const failedJob = await tx.query.jobs.findFirst({
            where: and(eq(jobs.projectId, projectId), eq(jobs.status, "FAILED")),
        });
        if (failedJob) {
            await tx.update(projects)
                .set({
                status: "ANALYSIS_FAILED",
                failedAt: now,
            })
                .where(eq(projects.id, projectId));
        }
        else {
            await tx.update(projects)
                .set({
                status: "ANALYSIS_COMPLETE",
                completedAt: now,
            })
                .where(eq(projects.id, projectId));
        }
    });
}
