export type OverviewSummary = {
    runningJobs: number;
    queuedJobs: number;
    failedJobs: number;
    totalSamples: number;
};
export type SummaryCardRowProps = {
    data: OverviewSummary;
};
export type SummaryCardInfo = {
    label: string;
    value: number;
    statusColor: string;
};
export type ProjectSummary = {
    id: string;
    name: string;
    description?: string | null;
    status?: string | null;
    sampleCount: number;
    latestJobStatus?: string | null;
    latestJobStartedAt?: string | null;
    createdAt: string;
};
export type RecentJobRow = {
    jobId: string;
    sampleName: string;
    projectName: string;
    runStatus: string | null;
    runStartedAt: string | null;
    runFinishedAt: string | null;
    runDurationSeconds: number | null;
    runArtifactsCount: number;
};
