import { db } from "../../db";
import { projects, sampleUploads, jobs } from "../../schema";
import { eq, and, isNull } from "drizzle-orm";
import { ProjectTransitionError } from "./types";
export async function createJobRowsThenSetProjectToRunning(projectId: string): Promise<string[]> {
  return db.transaction(async (tx) => {
    const inserted = await tx.insert(jobs).select(
      tx.select({
        projectId: projects.id,
        sampleUploadId: sampleUploads.id,
        genomeAssemblyId: projects.genomeAssemblyId,
        tdnaAssemblyId: projects.tdnaAssemblyId,
        annotationId: projects.annotationId,
        parametersJson: projects.parametersJson,
      })
        .from(sampleUploads)
        .innerJoin(projects, eq(sampleUploads.projectId, projects.id))
        .where(
          and(
            eq(projects.id, projectId),
            eq(sampleUploads.status, "READY"),
            eq(projects.status, "DRAFT"),
            isNull(sampleUploads.deletedAt),
            isNull(sampleUploads.deletionRequestedAt),
            isNull(projects.deletionRequestedAt)
          )
        )
    ).returning({ id: jobs.id });

    if (inserted.length === 0) {
      throw new ProjectTransitionError(`Transition from DRAFT to ANALYSIS_RUNNING Failed for Project: ${projectId}`);
    }

    await tx.update(projects)
      .set({ status: "ANALYSIS_RUNNING" })
      .where(eq(projects.id, projectId));

    return inserted.map(j => j.id);
  });
}
