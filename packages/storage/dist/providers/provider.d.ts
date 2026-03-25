import type { StoreFileInput, StoreFileResult, StorageBackend } from "../types";
export declare function makeStorageProvider(backend: StorageBackend, opts: {
    publicBaseUrl: string;
    TMP_SUFFIX: string;
}): {
    storeFile(input: StoreFileInput): Promise<StoreFileResult>;
    readText(key: string): Promise<string>;
    delete(key: string): Promise<void>;
    getLocalPath(key: string): string;
    getPublicUrl(key: string): Promise<string>;
};
//# sourceMappingURL=provider.d.ts.map