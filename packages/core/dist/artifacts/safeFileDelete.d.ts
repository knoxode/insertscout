export declare function safeDelete(filePath: string, FS_DELETE_RETRIES: number, FS_DELETE_RETRY_MS: number): Promise<{
    ok: boolean;
    missing?: never;
    error?: never;
} | {
    ok: boolean;
    missing: boolean;
    error?: never;
} | {
    ok: boolean;
    error: any;
    missing?: never;
}>;
