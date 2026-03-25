import { InsertionLocus } from "../analysis/insertion";
import type { ProjectBase } from "./types";
/**
 * Minimal artifact DTO exposed to the frontend.
 * We intentionally avoid exposing meta files or storage internals.
 */
export type ArtifactDTO = {
    id: string;
    path: string;
    sizeBytes: number;
    createdAt: Date;
};
/**
 * Execution metadata for the chosen (latest successful) run.
 * attemptNumber is optional — include if you store it in jobRuns.
 */
export type ExecutionDTO = {
    runId: string;
    attemptNumber?: number;
    startedAt: Date;
    completedAt: Date;
    pipelineVersion?: string | null;
};
/**
 * Completed job result (one per Job / one per Sample)
 */
export type CompletedJobDTO = {
    jobId: string;
    sample: {
        id: string;
        originalFilename: string | null;
        fileSizeBytes?: number | null;
    };
    execution: ExecutionDTO;
    summary: {
        insertionCount: number;
        insertions: InsertionLocus[];
    };
    alignment: {
        bam: ArtifactDTO;
        bai: ArtifactDTO;
    };
    reference: {
        combinedFasta: ArtifactDTO;
        combinedFai: ArtifactDTO;
    };
    analysis: {
        insertionLociJson: ArtifactDTO;
    };
    manifest: ArtifactDTO;
};
/**
 * CompletedProject projection: project-level metadata + one CompletedJobDTO per Job.
 */
export type CompletedProjectDTO = {
    project: ProjectBase & {
        completedAt: Date;
        genomeAssembly: {
            id: string;
            name: string;
            version: string;
        };
    };
    jobs: CompletedJobDTO[];
};
export declare function getCompletedProjectAggregate(projectId: string, userId: string): Promise<CompletedProjectDTO>;
