export type FileRetrieveFailureReason = "NOT_FOUND" | "UNAUTHORIZED" | "INVALID_NAMESPACE" | "INTERNAL_ERROR";
export type ApiFileRetrievalResult = {
    ok: true;
    absolutePath: string;
} | {
    ok: false;
    reason: FileRetrieveFailureReason;
    message: string;
};
export declare function apiFileRetrieve(incomingRelativePath: string, key: string[], userId: string): Promise<ApiFileRetrievalResult>;
