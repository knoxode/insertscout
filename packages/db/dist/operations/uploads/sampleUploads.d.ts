export declare function insertRowPreSampleUploadDB({ userId, projectId, originalName, checksum, size }: {
    userId: string;
    projectId: string;
    originalName: string;
    checksum: string;
    size: number;
}): Promise<{
    id: string;
    status: "FAILED" | "READY" | "UPLOADING" | "DELETING" | "DELETED";
} | undefined>;
export declare function updateAfterSampleUploadStoreDB({ id, storedPath }: {
    id: string;
    storedPath: string;
}): Promise<{
    id: string;
    status: "FAILED" | "READY" | "UPLOADING" | "DELETING" | "DELETED";
} | undefined>;
