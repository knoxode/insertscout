import type { FileSource, StorageBackend } from "../types";
export declare function uploadWithChecksum(backend: StorageBackend, source: FileSource, destTemp: string): Promise<{
    checksum: string;
}>;
//# sourceMappingURL=uploadWithChecksum.d.ts.map