export declare function resolveFastaUrls({ genomeAssemblyId, plasmidAssemblyId }: {
    genomeAssemblyId: string;
    plasmidAssemblyId: string | null;
}): Promise<{
    fastaUrl: string;
    faiUrl: string;
}>;
