export type ArtifactType = "BAM" | "BAI" | "INSERTION_JSON" | "MANIFEST" | "LOG" | "OTHER";
export type AnalysisArtifact = {
    type: ArtifactType;
    path: string;
    sizeBytes: number;
};
