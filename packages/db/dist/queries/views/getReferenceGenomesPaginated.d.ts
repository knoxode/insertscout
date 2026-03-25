type PaginationOptions = {
    page?: number;
    pageSize?: number;
    search?: string;
};
export declare function getReferenceGenomesPaginated(userId: string, options?: PaginationOptions): Promise<{
    rows: {
        id: string;
        sourceUploadId: string | null;
        name: string;
        version: string;
        species: string | null;
        kind: "GENOME" | "TDNA";
        provenance: "SYSTEM" | "USER" | "EXTERNAL";
        scope: "GLOBAL" | "PRIVATE";
        ownerUserId: string | null;
        fastaPath: string;
        indexPath: string | null;
        remoteUri: string | null;
        checksum: string;
        isLocked: boolean;
        createdAt: Date;
    }[];
    totalCount: number;
    page: number;
    pageSize: number;
}>;
export {};
