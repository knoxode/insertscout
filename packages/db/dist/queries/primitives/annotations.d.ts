export declare function getReferenceAnnotations(userId: string): Promise<{
    id: string;
    sourceUploadId: string | null;
    assemblyId: string;
    name: string;
    version: string | null;
    format: "GTF" | "GFF3" | "BED";
    annotationPath: string;
    indexPath: string | null;
    indexStatus: "RUNNING" | "FAILED" | "COMPLETED" | "RETRYING" | "PENDING";
    indexError: string | null;
    indexStartedAt: Date | null;
    indexedAt: Date | null;
    checksum: string;
    provenance: "SYSTEM" | "USER" | "EXTERNAL";
    scope: "GLOBAL" | "PRIVATE";
    ownerUserId: string | null;
    createdAt: Date;
}[]>;
