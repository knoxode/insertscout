import type { PublishJobResultsInput } from "./types";
import { AnalysisArtifact as PublishedArtifact } from "@insertscout/core/analysis/artifacts";
export declare function publishJobResults({ storageProvider, jobId, jobRunId, workspacePath, results, projectId, }: PublishJobResultsInput): Promise<PublishedArtifact[]>;
