import type { ProjectSummary } from "../types";
type PaginationOptions = {
    page?: number;
    pageSize?: number;
    search?: string;
    includeDeleted?: boolean;
};
export declare function getUserProjects(userId: string, options?: PaginationOptions): Promise<{
    rows: ProjectSummary[];
    totalCount: number;
    page: number;
    pageSize: number;
}>;
export {};
