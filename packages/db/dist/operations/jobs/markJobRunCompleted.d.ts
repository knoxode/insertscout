type MarkJobRunCompletedResult = {
    projectId: string;
    userId: string;
    status: "STILL_RUNNING";
} | {
    projectId: string;
    userId: string;
    status: "ANALYSIS_FAILED";
} | {
    projectId: string;
    userId: string;
    status: "ANALYSIS_COMPLETE";
};
export declare function markJobRunCompleted({ jobId, jobRunId, }: {
    jobId: string;
    jobRunId: string;
}): Promise<MarkJobRunCompletedResult>;
export {};
