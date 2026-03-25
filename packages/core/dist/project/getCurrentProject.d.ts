export declare function getProjectStatus(projectId: string, userId: string): Promise<{
    id: string;
    status: "ARCHIVED" | "DRAFT" | "ANALYSIS_RUNNING" | "ANALYSIS_COMPLETE" | "ANALYSIS_FAILED";
}>;
