import { referenceUploads } from "../../schema";
export declare function insertReferenceUploadDB({ userId, type, originalName, checksum, size }: {
    userId: string;
    type: typeof referenceUploads.$inferInsert["type"];
    originalName: string;
    checksum: string;
    size: number;
}): Promise<{
    id: string;
} | undefined>;
export declare function updateAfterReferenceUploadStoreDB({ id, storedPath }: {
    id: string;
    storedPath: string;
}): Promise<{
    id: string;
    status: "FAILED" | "READY" | "UPLOADING" | "DELETING" | "DELETED";
} | undefined>;
