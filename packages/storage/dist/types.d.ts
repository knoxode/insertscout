import type { Readable } from "node:stream";
import type { Buffer } from "node:buffer";
export type FileSource = {
    kind: "path";
    path: string;
    sizeBytes: number;
} | {
    kind: "stream";
    stream: Readable;
    sizeBytes: number;
} | {
    kind: "file";
    file: File;
    sizeBytes: number;
};
export type UploadType = "sample" | "job_artifact" | "genome" | "annotation" | "tdna" | "combined_reference";
export type StoreFileInput = {
    uploadType: UploadType;
    uploadId?: string;
    projectId?: string;
    userId?: string;
    entityId: string;
    jobRunId?: string;
    originalFilename: string;
    source: FileSource;
};
export type StoreFileResult = {
    storedPath: string;
    checksum: string;
};
export interface StorageBackend {
    putStream(key: string, stream: Readable, opts?: {
        mode?: number;
    }): Promise<void>;
    putBuffer?(key: string, buffer: Buffer, opts?: {
        mode?: number;
    }): Promise<void>;
    move?(from: string, to: string): Promise<void>;
    copy(from: string, to: string): Promise<void>;
    rename(fromPath: string, toPath: string): Promise<void>;
    delete(key: string): Promise<void>;
    exists(key: string): Promise<boolean>;
    getPublicUrl?(key: string, opts?: {
        expiresIn?: number;
    }): Promise<string>;
    getLocalPath(key: string): string;
}
export type StorageProvider = {
    storeFile(input: StoreFileInput): Promise<StoreFileResult>;
    readText(key: string): Promise<string>;
    delete(key: string): Promise<void>;
    getLocalPath(key: string): string;
    getPublicUrl(key: string, options?: {
        expiresIn?: number;
    }): Promise<string>;
};
//# sourceMappingURL=types.d.ts.map