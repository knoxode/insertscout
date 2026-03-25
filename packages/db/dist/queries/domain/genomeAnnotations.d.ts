export declare function findAnnotationsNeedingIndexing(): Promise<{
    id: string;
    name: string;
    createdAt: Date;
    scope: "GLOBAL" | "PRIVATE";
    checksum: string;
    sourceUploadId: string | null;
    version: string | null;
    provenance: "SYSTEM" | "USER" | "EXTERNAL";
    ownerUserId: string | null;
    indexPath: string | null;
    assemblyId: string;
    format: "GTF" | "GFF3" | "BED";
    annotationPath: string;
    indexStatus: "RUNNING" | "FAILED" | "COMPLETED" | "RETRYING" | "PENDING";
    indexError: string | null;
    indexStartedAt: Date | null;
    indexedAt: Date | null;
}[]>;
