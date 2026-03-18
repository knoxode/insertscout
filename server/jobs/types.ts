import type { Job as BullJob } from "bullmq";
import { IndexResult } from "./indexGenomeAnnotation/types";

export type CascadeResult = {
  deletedProjects: number;
  deletedSamples: number;
  deletedJobs: number;
  deletedJobRuns: number;
  deletedArtifacts: number;
};

/**
 * JobMap: add new jobs here.
 * - key: job name used on the queue
 * - payload: the data shape producers will pass
 * - result: the handler's return type
 */
export type JobMap = {
  "bio-analysis-pipeline": {
    payload: { jobId: string };
    result: void;
  };

  "index-genome-annotation": {
    payload: { annotationId: string };
    result: IndexResult;
  };

  "delete-project": {
    payload: { projectId: string; force?: boolean };
    result: Pick<
      CascadeResult,
      "deletedProjects" | "deletedJobs" | "deletedJobRuns" | "deletedArtifacts"
    >;
  };

  "delete-sample": {
    payload: { sampleId: string; force?: boolean };
    result: Pick<
      CascadeResult,
      "deletedSamples" | "deletedJobs" | "deletedJobRuns" | "deletedArtifacts"
    >;
  };
};

export type JobName = keyof JobMap;
export type JobPayload<T extends JobName> = JobMap[T]["payload"];
export type JobResult<T extends JobName> = JobMap[T]["result"];

/**
 * Generic job context that's typed per-job.
 */
export type JobContext<T extends JobName = JobName> = {
  bullJob: BullJob<JobPayload<T>>;
  payload: JobPayload<T>;
  workerId: string;
};

export type JobHandler<T extends JobName = JobName> = (
  ctx: JobContext<T>
) => Promise<JobResult<T>>;
