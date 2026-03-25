import { genomeAnnotations } from "../../schema";
type AnnotationFormat = typeof genomeAnnotations.$inferInsert["format"];
/**
 * genome annotation updates
 */
export declare function setIndexProcessing(annotationId: string): Promise<void>;
export declare function setIndexCompleted(annotationId: string, indexPath: string): Promise<void>;
export declare function setIndexFailed(annotationId: string, errMsg: string): Promise<void>;
export declare function loadAnnotation(annotationId: string): Promise<{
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
} | undefined>;
export declare function updateAnnotationPath(annotationId: string, annotationPath: string, format: AnnotationFormat): Promise<{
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
} | null>;
export {};
