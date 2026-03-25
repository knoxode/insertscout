type GetRecentJobsOptions = {
    jobLimit?: number;
    offset?: number;
};
export declare function getRecentJobsRaw(userId: string, { jobLimit, offset }?: GetRecentJobsOptions): Promise<{
    rows: Record<string, unknown>[];
    totalCount: number;
}>;
export {};
