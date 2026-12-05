import { makeLocalBackend } from "./backend/localBackend";
import { makeStorageProvider } from "./providers/provider";
import type { StorageProvider } from "./types";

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
    throw new Error(
      "STORAGE_BACKEND=s3 is not implemented yet. Use STORAGE_BACKEND=local.",
    );
  }

  throw new Error(`Unknown STORAGE_BACKEND: ${backendType}`);
}

export const storageProvider: StorageProvider = getStorageProviderFromEnv();
