import { jobs } from "../../schema";
import { safeDBDelete } from "./_internal/safeDBDelete";
export async function softDeleteJob(jobId) {
    return safeDBDelete(jobs, jobs.id, jobs.deletedAt, jobId);
}
