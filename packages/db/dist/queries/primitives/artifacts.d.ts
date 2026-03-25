export declare function findArtifactsByRunIds(runIds: string[]): Promise<Map<string, {
    id: string;
    createdAt: Date;
    type: "BAM" | "BAI" | "INSERTION_JSON" | "MANIFEST" | "LOG" | "OTHER";
    deletedAt: Date | null;
    jobRunId: string;
    path: string;
    sizeBytes: number | null;
}[]>>;
