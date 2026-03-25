export default function getOrCreateCombinedReference({ genomeAssemblyDB, tdnaAssemblyDB, genomeFastaPath, plasmidAssemblyPath, workspacePath, }: {
    genomeAssemblyDB: any;
    tdnaAssemblyDB: any;
    genomeFastaPath: string;
    plasmidAssemblyPath: string;
    workspacePath: string;
}): Promise<{
    combinedReferencePath: string;
    storedFastaPath: string;
    fastaIndexPath: string;
    id?: string;
    genomeAssemblyId?: string;
    plasmidAssemblyId?: string;
    checksum?: string;
    fastaPath?: string;
    cassetteLength?: number;
    originalPlasmidLength?: number;
    backboneStart?: number;
    plasmidRotationOffset?: number;
    status?: "FAILED" | "BUILDING" | "READY";
    createdAt?: Date;
    deletedAt?: Date | null;
}>;
