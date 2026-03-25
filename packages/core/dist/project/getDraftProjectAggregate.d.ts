import type { DBDraftProjectDTO } from "@insertscout/db/queries/domain";
import { type ProjectReadinessResult } from "./readiness";
export type DraftProjectDTO = DBDraftProjectDTO & {
    readiness: ProjectReadinessResult;
};
export declare function getDraftProjectAggregate(projectId: string, userId: string): Promise<DraftProjectDTO>;
