import { makeLocalStorageProvider } from "./local";
import { makeS3StorageProvider } from "./s3";
import type { StorageProvider } from "@/lib/storage/types";

const backendType = process.env.STORAGE_BACKEND || "local";

let storageProvider: StorageProvider;

if (backendType === "local") {
  storageProvider = makeLocalStorageProvider(process.env.STORAGE_PATH);
} else if (backendType === "s3") {
  storageProvider = makeS3StorageProvider();
} else {
  throw new Error(`Unknown STORAGE_BACKEND: ${backendType}`);
}

export { storageProvider };
export default storageProvider;
