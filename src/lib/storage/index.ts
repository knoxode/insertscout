import { localStorageProvider } from "@/src/lib/storage/local";
import { s3StorageProvider } from "@/src/lib/storage/s3";
import { StorageProvider } from "@/src/lib/storage/types";

function resolveStorageProvider(): StorageProvider {
  const driver = process.env.STORAGE_DRIVER ?? "local";

  switch (driver) {
    case "s3":
      return s3StorageProvider;
    case "local":
    default:
      return localStorageProvider;
  }
}

export const storageProvider = resolveStorageProvider();
