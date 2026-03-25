export declare function findJobRunsByJobIds(jobIds: string[]): Promise<{
    id: string;
    status: "RUNNING" | "FAILED" | "COMPLETED";
    deletedAt: Date | null;
    startedAt: Date;
    finishedAt: Date | null;
    jobId: string;
    workerId: string;
    heartbeatAt: Date;
    errorMessage: string | null;
    exitCode: number | null;
    logPath: string | null;
}[]>;
