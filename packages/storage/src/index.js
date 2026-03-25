import { makeLocalBackend } from "./backend/localBackend";
import { makeS3Backend } from "./backend/s3Backend";
import { makeStorageProvider } from "./providers/provider";
export { makeStorageProvider } from "./providers/provider";
function getStorageProviderFromEnv() {
    const backendType = process.env.STORAGE_BACKEND || 'local';
    if (backendType === "local") {
        return makeStorageProvider(makeLocalBackend(process.env.STORAGE_LOC || '/var/lib/insertscout'));
    }
    if (backendType === "s3") {
        return makeStorageProvider(makeS3Backend(process.env.STORAGE_LOC || '/var/lib/insertscout'));
    }
    throw new Error(`Unknown STORAGE_BACKEND: ${backendType}`);
}
export const storageProvider = getStorageProviderFromEnv();
