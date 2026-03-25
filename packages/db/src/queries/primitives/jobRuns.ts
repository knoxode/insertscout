import { db } from "../../db";
import { jobRuns } from "../../schema";

import { inArray } from "drizzle-orm";
export async function findJobRunsByJobIds(jobIds: string[]) {
  return db.query.jobRuns.findMany({
    where: inArray(jobRuns.jobId, jobIds),
  });
}
