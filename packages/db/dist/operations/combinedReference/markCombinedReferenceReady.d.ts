export declare function markCombinedReferenceReady(id: string, data: {
    fastaPath: string;
    fastaIndexPath: string;
    cassetteLength: number;
    originalPlasmidLength: number;
    backboneStart: number;
    plasmidRotationOffset: number;
}): Promise<{
    id: string;
    genomeAssemblyId: string;
    plasmidAssemblyId: string;
    checksum: string;
    fastaPath: string;
    fastaIndexPath: string;
    cassetteLength: number;
    originalPlasmidLength: number;
    backboneStart: number;
    plasmidRotationOffset: number;
    status: "FAILED" | "BUILDING" | "READY";
    createdAt: Date;
    deletedAt: Date | null;
} | undefined>;
