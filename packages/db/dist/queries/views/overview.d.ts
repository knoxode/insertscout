export declare function getOverviewRaw(userId: string): Promise<{
    jobStatusCounts: {
        status: "RUNNING" | "FAILED" | "COMPLETED" | "RETRYING" | "PENDING";
        count: number;
    }[];
    totalSamples: number;
}>;
