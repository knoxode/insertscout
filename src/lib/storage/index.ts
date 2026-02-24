import { makeLocalStorageProvider } from "./local";
import type { StorageProvider } from "@/lib/storage/types";

const backendType = process.env.STORAGE_BACKEND || "local";

let storageProvider: StorageProvider;

if (backendType === "local") {
  storageProvider = makeLocalStorageProvider(process.env.STORAGE_PATH);
} else {
  // future: create s3-backed provider and assign to storageProvider
  storageProvider = makeLocalStorageProvider(process.env.STORAGE_PATH);
}

export { storageProvider };      // named
export default storageProvider;  // keep if you need the default-import compatibility
