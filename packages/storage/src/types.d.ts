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
    kind: "buffer";
    buffer: Buffer;
    sizeBytes: number;
};
export type StoreFileInput = {
    keyPrefix: string;
    filename: string;
    source: FileSource;
};
export type StoreFileResult = {
    key: string;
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
    copy?(from: string, to: string): Promise<void>;
    delete?(key: string): Promise<void>;
    exists(key: string): Promise<boolean>;
    getPublicUrl?(key: string, opts?: {
        expiresIn?: number;
    }): Promise<string>;
    getLocalPath?(key: string): string;
}
export type StorageProvider = {
    storeFile(input: StoreFileInput): Promise<StoreFileResult>;
    readText(key: string): Promise<string>;
    delete(key: string): Promise<void>;
    getPublicUrl(key: string, options?: {
        expiresIn?: number;
    }): Promise<string>;
};
