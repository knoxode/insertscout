import { requestProjectDeletionInDb } from "@insertscout/db/operations/deletion";
import { jobQueue } from "@insertscout/queue";
import { createJobRowsThenSetProjectToRunning } from "@insertscout/db/operations/projects";
/* =========================
   Errors
   ========================= */
export class ProjectTransitionError extends Error {
    constructor(message) {
        super(message);
        this.name = "ProjectTransitionError";
    }
}
/* =========================
   Start Analysis Transition
   ========================= */
export async function startAnalysis(projectId) {
    const createdJobIds = await createJobRowsThenSetProjectToRunning(projectId);
    for (const jobId of createdJobIds) {
        await jobQueue.add("bio-analysis-pipeline", { jobId }, {
            attempts: 3,
            backoff: {
                type: "exponential",
                delay: 1000,
            },
        });
    }
    return createdJobIds;
}
export async function requestProjectDeletion(projectId) {
    const startTime = Date.now();
    const now = new Date();
    console.log(JSON.stringify({
        level: "info",
        event: "project.deletion.requested",
        projectId,
        timestamp: now.toISOString(),
    }));
    const transitioned = await requestProjectDeletionInDb(projectId);
    if (!transitioned) {
        console.log(JSON.stringify({
            level: "info",
            event: "project.deletion.noop",
            projectId,
            reason: "already_deleted_or_already_requested",
            durationMs: Date.now() - startTime,
            timestamp: new Date().toISOString(),
        }));
        return;
    }
    console.log(JSON.stringify({
        level: "info",
        event: "project.deletion.transitioned",
        projectId,
        durationMs: Date.now() - startTime,
        timestamp: new Date().toISOString(),
    }));
    await jobQueue.add("delete-project", { projectId }, {
        jobId: `delete-project-${projectId}`,
        attempts: 3,
        backoff: {
            type: "exponential",
            delay: 1000,
        },
    });
    console.log(JSON.stringify({
        level: "info",
        event: "project.deletion.enqueued",
        projectId,
        jobId: `delete-project-${projectId}`,
        durationMs: Date.now() - startTime,
        timestamp: new Date().toISOString(),
    }));
}
