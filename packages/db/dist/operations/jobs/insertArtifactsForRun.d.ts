import type { AnalysisArtifact } from "../../types";
export declare function insertArtifactsForRunDB({ jobRunId, artifactList, }: {
    jobRunId: string;
    artifactList: AnalysisArtifact[];
}): Promise<void>;
