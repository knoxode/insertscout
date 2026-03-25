import type { StoreFileInput, StoreFileResult, StorageBackend } from "../types";
export declare function makeStorageProvider(backend: StorageBackend, opts?: {
    fallbackPublicUrl?: (key: string) => string;
}): {
    storeFile(input: StoreFileInput): Promise<StoreFileResult>;
    readText(key: string): Promise<string>;
    delete(key: string): Promise<void>;
    getPublicUrl(key: string, options?: {
        expiresIn?: number;
    }): Promise<string>;
};
