export declare function markJobRunFailed({ jobId, jobRunId, exitCode, errorMessage, isFinalAttempt, }: {
    jobId: string;
    jobRunId: string;
    exitCode?: number;
    errorMessage?: string;
    isFinalAttempt: boolean;
}): Promise<void>;
