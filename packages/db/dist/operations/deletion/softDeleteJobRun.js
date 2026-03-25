import { jobRuns } from "../../schema";
import { safeDBDelete } from "./_internal/safeDBDelete";
export async function softDeleteJobRun(jobRunId) {
    return safeDBDelete(jobRuns, jobRuns.id, jobRuns.deletedAt, jobRunId);
}
