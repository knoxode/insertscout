import { makeLocalBackend } from "./backend/localBackend";
import { makeS3Backend } from "./backend/s3Backend";
import { makeStorageProvider } from "./providers/provider";
import { StorageProvider } from "./types";

// --- types ---
export type {
  FileSource,
  UploadType,
  StoreFileInput,
  StoreFileResult,
  StorageProvider
} from "./types";

export { makeStorageProvider } from "./providers/provider";

function getStorageProviderFromEnv(): StorageProvider {
  const backendType = process.env.STORAGE_BACKEND || "local";
  const publicBaseUrl = process.env.PUBLIC_API_BASE || "http://localhost:3000";
  const TMP_SUFFIX = ".tmp";

  if (backendType === "local") {
    return makeStorageProvider(
      makeLocalBackend(process.env.STORAGE_LOC || "/var/lib/insertscout"),
      { publicBaseUrl, TMP_SUFFIX },
    );
  }

  if (backendType === "s3") {
    return makeStorageProvider(
      makeS3Backend(process.env.STORAGE_LOC || "/var/lib/insertscout"),
      { publicBaseUrl, TMP_SUFFIX },
    );
  }

  throw new Error(`Unknown STORAGE_BACKEND: ${backendType}`);
}

export const storageProvider: StorageProvider = getStorageProviderFromEnv();
