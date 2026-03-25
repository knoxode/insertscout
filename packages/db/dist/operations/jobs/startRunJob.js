import { db } from "../../db";
import { jobs, jobRuns } from "../../schema";
import { and, eq } from "drizzle-orm";
export async function startJobRun({ jobId, workerId, }) {
    return db.transaction(async (tx) => {
        const updated = await tx
            .update(jobs)
            .set({
            status: "RUNNING",
            startedAt: new Date(),
        })
            .where(and(eq(jobs.id, jobId), eq(jobs.status, "PENDING")))
            .returning({ id: jobs.id });
        if (updated.length === 0) {
            return null;
        }
        const [run] = await tx
            .insert(jobRuns)
            .values({
            jobId,
            workerId,
            status: "RUNNING",
            startedAt: new Date(),
            heartbeatAt: new Date(),
        })
            .returning();
        return run;
    });
}
