/**
 * materialize annotationPath to a stable local path inside a temp dir.
 * returns { tmpDir, localPath } where caller is responsible for cleanup.
 */
export declare function materialize(annotationPath: string, annotationId: string): Promise<{
    tmpDir: string;
    localPath: string;
}>;
