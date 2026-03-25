import fs from "node:fs/promises";
import { uploadWithChecksum } from "../operations/uploadWithChecksum";
import { buildStoragePath } from "./../operations/buildStoragePath";
import { finalizeUpload } from "../operations/finalizeUpload";
import { writeMetadata } from "../operations/writeMetadata";
/* =========================
   Provider
   ========================= */
export function makeStorageProvider(backend, opts) {
    return {
        async storeFile(input) {
            const { destFinal, destTemp, storedFilename } = buildStoragePath(input, opts.TMP_SUFFIX);
            const { checksum } = await uploadWithChecksum(backend, input.source, destTemp);
            await finalizeUpload(backend, destTemp, destFinal);
            await writeMetadata(backend, destFinal, {
                uploadType: input.uploadType,
                uploadId: input.uploadId ?? null,
                projectId: input.projectId,
                entityId: input.entityId,
                originalFilename: input.originalFilename,
                storedFilename,
                storedRelativePath: destFinal,
                checksum,
                uploadedAt: new Date().toISOString(),
                sizeBytes: input.source.sizeBytes,
            });
            return { storedPath: destFinal, checksum };
        },
        async readText(key) {
            if (!backend.getLocalPath) {
                throw new Error("readText not supported by this backend");
            }
            const p = backend.getLocalPath(key);
            return fs.readFile(p, "utf8");
        },
        async delete(key) {
            if (!backend.delete) {
                throw new Error("Backend does not support delete");
            }
            await backend.delete(key);
        },
        getLocalPath(key) {
            if (backend.getLocalPath) {
                return backend.getLocalPath(key);
            }
            throw new Error("No local path strategy available");
        },
        async getPublicUrl(key) {
            const base = opts?.publicBaseUrl;
            if (!base) {
                throw new Error("PUBLIC_API_BASE is not configured");
            }
            const encoded = key.split("/").map(encodeURIComponent).join("/");
            return `${base}/api/storage/${encoded}`;
        },
    };
}
