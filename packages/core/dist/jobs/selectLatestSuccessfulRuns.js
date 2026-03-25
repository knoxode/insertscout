export function selectLatestSuccessfulRuns(jobRows, jobRunRows) {
    const runsByJob = new Map();
    for (const run of jobRunRows) {
        const bucket = runsByJob.get(run.jobId) ?? [];
        bucket.push(run);
        runsByJob.set(run.jobId, bucket);
    }
    const result = new Map();
    for (const job of jobRows) {
        const runsForJob = runsByJob.get(job.id) ?? [];
        const successRuns = runsForJob
            .filter((r) => r.status === "COMPLETED" && r.finishedAt !== null)
            .sort((a, b) => b.finishedAt.getTime() - a.finishedAt.getTime());
        const latestSuccessRun = successRuns[0];
        if (!latestSuccessRun) {
            throw new Error(`Job ${job.id} has no successful runs — project cannot be considered completed.`);
        }
        result.set(job.id, latestSuccessRun);
    }
    return result;
}
