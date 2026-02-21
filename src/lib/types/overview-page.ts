
export type OverviewSummary = {
  runningJobs: number;
  queuedJobs: number;
  failedJobs: number;
  totalSamples: number;
}

export type SummaryCardRowProps = {
  data: OverviewSummary;
}

export type SummaryCardInfo = {
  label: string,
  value: number,
  statusColor: string,

}

export type ProjectSummary = {
  id: string;
  name: string;
  description?: string | null;
  status?: string | null;           // Project-level status if you have one
  sampleCount: number;
  latestJobStatus?: string | null;
  latestJobStartedAt?: string | null; // ISO timestamp or null
  createdAt: string;
};

export type RecentJobRow = {
  jobId: string;
  sampleUploadId: string;
  projectId: string;
  projectName: string | null;
  tdnaAssemblyId: string | null;
  genomeAssemblyId: string | null;
  annotationId: string | null;
  parametersJson: any;
  priority: number;
  jobCreatedAt: string; // ISO

  // latest run (may be null)
  runId: string | null;
  runStatus: string | null;
  runWorkerId: string | null;
  runStartedAt: string | null;
  runFinishedAt: string | null;
  runDurationSeconds: number | null;
  runExitCode: number | null;
  runLogPath: string | null;
  runArtifactsCount: number;
};

