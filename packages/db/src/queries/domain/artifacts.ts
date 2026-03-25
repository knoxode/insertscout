import { db } from "../../db";
import { artifacts, jobs, jobRuns, projects } from "../../schema";

import { eq, and } from "drizzle-orm";

export async function findSingleArtifactUserValidated(userId: string, storedPath: string): Promise<string | false> {
  const [result] = await db
    .select({
      artifactPath: artifacts.path,
    })
    .from(artifacts)
    .innerJoin(jobRuns, eq(artifacts.jobRunId, jobRuns.id))
    .innerJoin(jobs, eq(jobRuns.jobId, jobs.id))
    .innerJoin(projects, and(
      eq(jobs.projectId, projects.id),
      eq(projects.userId, userId),
    )
    )
    .where(eq(artifacts.path, storedPath))

  if (!result) {
    return false;
  }
  return result.artifactPath;
}

