export declare function waitForCombinedReferenceReady(id: string): Promise<{
    id: string;
    createdAt: Date;
    status: "FAILED" | "BUILDING" | "READY";
    checksum: string;
    deletedAt: Date | null;
    fastaPath: string;
    genomeAssemblyId: string;
    plasmidAssemblyId: string;
    fastaIndexPath: string;
    cassetteLength: number;
    originalPlasmidLength: number;
    backboneStart: number;
    plasmidRotationOffset: number;
}>;
