export declare function uploadIndexAndGz({ entityId, userId, baseFilename, gzLocal, tbiLocal, }: {
    entityId: string;
    userId: string;
    baseFilename: string;
    gzLocal: string;
    tbiLocal: string;
}): Promise<{
    gzPath: string;
    indexPath: string;
}>;
