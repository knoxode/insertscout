import { getRecentJobsRaw } from "@insertscout/db/queries/views";
export async function getRecentJobsForUser(userId, { jobLimit = 10, offset = 0 } = {}) {
    const { rows, totalCount } = await getRecentJobsRaw(userId, {
        jobLimit,
        offset,
    });
    const mapped = rows.map((r) => ({
        jobId: String(r.job_id),
        sampleName: String(r.sample_name),
        projectName: String(r.project_name),
        runStatus: r.run_status ?? null,
        runStartedAt: r.run_started_at
            ? new Date(r.run_started_at).toISOString()
            : null,
        runFinishedAt: r.run_finished_at
            ? new Date(r.run_finished_at).toISOString()
            : null,
        runDurationSeconds: r.run_duration_seconds != null
            ? Number(r.run_duration_seconds)
            : null,
        runArtifactsCount: Number(r.run_artifacts_count ?? 0),
    }));
    return { rows: mapped, totalCount };
}
