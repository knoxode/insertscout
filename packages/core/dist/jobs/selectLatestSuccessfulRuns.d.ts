import { JobLike, JobRunLike } from "./types";
type SuccessfulRun<TRun> = TRun & {
    status: "COMPLETED";
    finishedAt: Date;
};
export declare function selectLatestSuccessfulRuns<TJob extends JobLike, TRun extends JobRunLike>(jobRows: TJob[], jobRunRows: TRun[]): Map<string, SuccessfulRun<TRun>>;
export {};
