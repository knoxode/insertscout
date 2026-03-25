import { jobRuns } from "../../schema";
import { safeDBDelete } from "./_internal/safeDBDelete";

export async function softDeleteJobRun(jobRunId: string): Promise<boolean> {
  return safeDBDelete(jobRuns, jobRuns.id, jobRuns.deletedAt, jobRunId);
}
