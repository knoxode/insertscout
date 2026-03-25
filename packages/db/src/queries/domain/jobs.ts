import { db } from "../../db";
import { jobs, sampleUploads } from "../../schema";

import { and, eq, isNull } from "drizzle-orm";

export async function findJobsWithSamples(projectId: string) {
  const rows = await db
    .select({
      job: jobs,
      sampleUpload: sampleUploads,
    })
    .from(jobs)
    .innerJoin(sampleUploads, eq(sampleUploads.id, jobs.sampleUploadId))
    .where(
      and(
        eq(jobs.projectId, projectId),
        isNull(sampleUploads.deletedAt),
      ),
    );

  return rows.map((row) => ({
    ...row.job,
    sampleUpload: row.sampleUpload,
  }));
}
