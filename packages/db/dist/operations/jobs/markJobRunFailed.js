import { db } from "../../db";
import { jobs, jobRuns, projects } from "../../schema";
import { eq, and, or } from "drizzle-orm";
export async function markJobRunFailed({ jobId, jobRunId, exitCode, errorMessage, isFinalAttempt, }) {
    return db.transaction(async (tx) => {
        const now = new Date();
        // 1️⃣ Mark this run failed (attempt-level)
        await tx.update(jobRuns)
            .set({
            status: "FAILED",
            finishedAt: now,
            exitCode: exitCode ?? 1,
            errorMessage: errorMessage ?? null,
        })
            .where(eq(jobRuns.id, jobRunId));
        if (!isFinalAttempt) {
            // 2️⃣ Logical job not failed yet — retry pending
            await tx.update(jobs)
                .set({
                status: "RETRYING",
                finishedAt: null, // clear terminal timestamp
            })
                .where(eq(jobs.id, jobId));
            return; // project state unchanged
        }
        // 3️⃣ Retry budget exhausted → job truly failed
        const [job] = await tx.update(jobs)
            .set({
            status: "FAILED",
            finishedAt: now,
        })
            .where(eq(jobs.id, jobId))
            .returning({ projectId: jobs.projectId });
        if (!job) {
            throw new Error(`[DB: markJobRunFailed] Job not found: ${jobId}`);
        }
        const projectId = job.projectId;
        // 4️⃣ Check if all jobs are terminal
        const activeJob = await tx.query.jobs.findFirst({
            where: and(eq(jobs.projectId, projectId), or(eq(jobs.status, "PENDING"), eq(jobs.status, "RUNNING"), eq(jobs.status, "RETRYING"))),
        });
        if (activeJob) {
            return;
        }
        // 5️⃣ At least one job FAILED → project fails
        await tx.update(projects)
            .set({
            status: "ANALYSIS_FAILED",
            failedAt: now,
        })
            .where(eq(projects.id, projectId));
    });
}
