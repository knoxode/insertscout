import { db } from "../../db";
import { jobs } from "../../schema";
import { inArray, eq } from "drizzle-orm";
export async function findJobsByIds(jobIds) {
    return db.query.jobs.findMany({
        where: inArray(jobs.id, jobIds),
    });
}
export async function findJobsByProjectId(projectId) {
    return db.query.jobs.findMany({
        where: eq(jobs.projectId, projectId),
    });
}
export async function findJobsBySampleId(sampleId) {
    return db.query.jobs.findMany({
        where: eq(jobs.sampleUploadId, sampleId),
    });
}
