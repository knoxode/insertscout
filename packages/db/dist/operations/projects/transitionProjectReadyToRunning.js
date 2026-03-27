import { db } from "../../db";
import { projects, sampleUploads, jobs } from "../../schema";
import { eq, and, isNull } from "drizzle-orm";
import { ProjectTransitionError } from "./types";
export async function createJobRowsThenSetProjectToRunning(projectId) {
    return db.transaction(async (tx) => {
        const rows = await tx
            .select({
            sampleUploadId: sampleUploads.id,
            genomeAssemblyId: projects.genomeAssemblyId,
            tdnaAssemblyId: projects.tdnaAssemblyId,
            annotationId: projects.annotationId,
            parametersJson: projects.parametersJson,
        })
            .from(sampleUploads)
            .innerJoin(projects, eq(sampleUploads.projectId, projects.id))
            .where(and(eq(projects.id, projectId), eq(sampleUploads.status, "READY"), eq(projects.status, "DRAFT"), isNull(sampleUploads.deletedAt), isNull(sampleUploads.deletionRequestedAt), isNull(projects.deletionRequestedAt)));
        const jobRows = rows.map((row) => {
            if (row.genomeAssemblyId === null) {
                throw new ProjectTransitionError(`Project ${projectId} is missing genomeAssemblyId, so analysis cannot start`);
            }
            return {
                sampleUploadId: row.sampleUploadId,
                projectId,
                status: "PENDING",
                tdnaAssemblyId: row.tdnaAssemblyId ?? null,
                genomeAssemblyId: row.genomeAssemblyId,
                annotationId: row.annotationId ?? null,
                parametersJson: row.parametersJson ?? {},
                priority: 0,
            };
        });
        if (jobRows.length === 0) {
            throw new ProjectTransitionError(`Transition from DRAFT to ANALYSIS_RUNNING Failed for Project: ${projectId}`);
        }
        const inserted = await tx.insert(jobs).values(jobRows).returning({ id: jobs.id });
        await tx
            .update(projects)
            .set({ status: "ANALYSIS_RUNNING" })
            .where(eq(projects.id, projectId));
        return inserted.map((j) => j.id);
    });
}
