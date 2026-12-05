import { storageProvider } from "@insertscout/storage";
import fs from "fs/promises";
import { logger } from "../../worker/logger";

export async function uploadIndexAndGz({
  entityId,
  userId,
  baseFilename,
  gzLocal,
  tbiLocal,
}: {
  entityId: string;
  userId: string;
  baseFilename: string;
  gzLocal: string;
  tbiLocal: string;
}) {
  const gzStat = await fs.stat(gzLocal);
  const tbiStat = await fs.stat(tbiLocal);

  logger.info(
    { entityId, userId, baseFilename, gzLocal, tbiLocal },
    "Uploading annotation index",
  );

  const gzStore = await storageProvider.storeFile({
    uploadType: "annotation",
    userId,
    entityId,
    originalFilename: `${baseFilename}.gz`,
    source: {
      kind: "path",
      path: gzLocal,
      sizeBytes: gzStat.size,
    },
  });

  const tbiStore = await storageProvider.storeFile({
    uploadType: "annotation",
    userId,
    entityId,
    originalFilename: `${baseFilename}.gz.tbi`,
    source: {
      kind: "path",
      path: tbiLocal,
      sizeBytes: tbiStat.size,
    },
  });

  logger.info(
    {
      gzStoredPath: gzStore.storedPath,
      tbiStoredPath: tbiStore.storedPath,
    },
    "Uploaded annotation index",
  );

  return {
    gzPath: gzStore.storedPath,
    indexPath: tbiStore.storedPath,
  };
}
