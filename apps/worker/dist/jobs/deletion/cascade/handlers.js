import { findJobsBySampleId, findJobsByProjectId, findJobRunsByJobIds, findArtifactsByRunIds } from "@insertscout/db/queries/primitives";
import { deleteArtifactById, deleteSampleUpload, softDeleteJob, softDeleteJobRun, softDeleteProject, } from "@insertscout/db/operations/deletion";
export const cascadeHandlers = {
    artifact: {
        async getChildren() {
            return [];
        },
        async delete(artifactId) {
            await deleteArtifactById(artifactId);
        },
    },
    jobRun: {
        async getChildren(jobRunId) {
            const artifactsMap = await findArtifactsByRunIds([jobRunId]);
            const artifacts = artifactsMap.get(jobRunId) ?? [];
            return artifacts.map(a => ({
                type: "artifact",
                id: a.id,
            }));
        },
        async delete(jobRunId) {
            const didDelete = await softDeleteJobRun(jobRunId);
            if (!didDelete)
                return;
        },
    },
    job: {
        async getChildren(jobId) {
            const runs = await findJobRunsByJobIds([jobId]);
            return runs.map(r => ({
                type: "jobRun",
                id: r.id,
            }));
        },
        async delete(jobId) {
            const didDelete = await softDeleteJob(jobId);
            if (!didDelete)
                return;
        },
    },
    sample: {
        async getChildren(sampleId) {
            const jobs = await findJobsBySampleId(sampleId);
            return jobs.map(j => ({
                type: "job",
                id: j.id,
            }));
        },
        async delete(sampleId) {
            await deleteSampleUpload(sampleId);
        },
    },
    project: {
        async getChildren(projectId) {
            const jobs = await findJobsByProjectId(projectId);
            return jobs.map(j => ({
                type: "job",
                id: j.id,
            }));
        },
        async delete(projectId) {
            const didDelete = await softDeleteProject(projectId);
            if (!didDelete)
                return;
        },
    },
};
;
