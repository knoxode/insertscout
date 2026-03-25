import { RecentJobRow } from "../types";
export declare function getRecentJobsForUser(userId: string, { jobLimit, offset }?: {
    jobLimit?: number;
    offset?: number;
}): Promise<{
    rows: RecentJobRow[];
    totalCount: number;
}>;
