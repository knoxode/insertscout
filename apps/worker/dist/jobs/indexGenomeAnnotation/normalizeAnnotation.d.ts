import type { GenomeAnnotationRow } from "@insertscout/db/types";
/**
 * Remove invalid UTF-8 and control characters
 * while preserving tabs/newlines required for GFF3.
 */
export declare function sanitizeAnnotation(input: string, output: string): Promise<void>;
/**
 * Normalize an annotation file before indexing.
 *
 * Responsibilities:
 * - convert GTF → GFF3
 * - sanitize invalid UTF-8 / control characters
 * - normalize GFF3 header
 * - update DB if canonical format changes
 */
export declare function normalizeAnnotation(opts: {
    annotationId: string;
    localPath: string;
    format: GenomeAnnotationRow["format"];
    remotePath: string;
}): Promise<{
    path: string;
    format: GenomeAnnotationRow["format"];
}>;
