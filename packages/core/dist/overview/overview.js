import { getOverviewRaw } from "@insertscout/db/queries/views";
export async function getOverviewSummary(userId) {
    const { jobStatusCounts, totalSamples } = await getOverviewRaw(userId);
    const summary = {
        running: 0,
        queued: 0,
        failed: 0,
    };
    for (const row of jobStatusCounts) {
        if (row.status === "RUNNING")
            summary.running = Number(row.count);
        if (row.status === "PENDING")
            summary.queued = Number(row.count);
        if (row.status === "FAILED")
            summary.failed = Number(row.count);
    }
    return {
        runningJobs: summary.running,
        queuedJobs: summary.queued,
        failedJobs: summary.failed,
        totalSamples,
    };
}
