/**
 * Ensure the first directive of a GFF3 file is:
 *
 *   ##gff-version 3
 *
 * Behavior:
 * - Detect existing version directives (##gff-version, ##gff-3, etc.)
 * - Normalize them to "##gff-version 3"
 * - Move the directive to the top of the header
 * - Preserve other comment lines
 * - Stream the rest of the file unchanged
 */
export declare function ensureGffHeader(inputPath: string, outputPath: string): Promise<void>;
