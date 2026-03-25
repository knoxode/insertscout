import type { ProjectAggregate } from "packages/db/src/operations/projects/types";
import { SampleSummary, ProjectReadiness } from "./types";
export type ProjectReadinessResult = ProjectReadiness & {
    blockingReasons: string[];
    warnings: string[];
};
export declare function computeProjectReadiness(project: ProjectAggregate, samples: SampleSummary[]): ProjectReadinessResult;
