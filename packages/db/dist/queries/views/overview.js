import { db } from "../../db";
import { jobs, sampleUploads, projects } from "../../schema";
import { eq, sql } from "drizzle-orm";
export async function getOverviewRaw(userId) {
    const jobStatusCounts = await db
        .select({
        status: jobs.status,
        count: sql `count(${jobs.id})`,
    })
        .from(jobs)
        .innerJoin(projects, eq(jobs.projectId, projects.id))
        .where(eq(projects.userId, userId))
        .groupBy(jobs.status);
    const totalSamplesResult = await db
        .select({
        count: sql `count(${sampleUploads.id})`,
    })
        .from(sampleUploads)
        .where(eq(sampleUploads.userId, userId));
    return {
        jobStatusCounts,
        totalSamples: Number(totalSamplesResult[0]?.count ?? 0),
    };
}
