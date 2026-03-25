type PaginationOptions = {
    page?: number;
    pageSize?: number;
    search?: string;
};
export type GenomeAnnotationRow = Awaited<ReturnType<typeof getReferenceAnnotationRows>>["rows"][number];
export declare function getReferenceAnnotationRows(userId: string, options?: PaginationOptions): Promise<{
    rows: {
        id: string;
        name: string;
        version: string | null;
        format: "GTF" | "GFF3" | "BED";
        provenance: "SYSTEM" | "USER" | "EXTERNAL";
        createdAt: Date;
        assemblyId: string | null;
        assemblyName: string | null;
        assemblyVersion: string | null;
    }[];
    totalCount: number;
    page: number;
    pageSize: number;
}>;
export {};
