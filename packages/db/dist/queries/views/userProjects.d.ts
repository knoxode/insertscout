type GetUserProjectsOptions = {
    page?: number;
    pageSize?: number;
    search?: string;
    includeDeleted?: boolean;
};
export declare function getUserProjectsRaw(userId: string, options?: GetUserProjectsOptions): Promise<{
    rows: {
        id: string;
        name: string;
        description: string | null;
        createdAt: Date;
        status: "ARCHIVED" | "DRAFT" | "ANALYSIS_RUNNING" | "ANALYSIS_COMPLETE" | "ANALYSIS_FAILED";
        sampleCount: number;
        latestJobStartedAt: Date | null;
        latestJobStatus: string | null;
    }[];
    totalCount: number;
    page: number;
    pageSize: number;
}>;
export {};
