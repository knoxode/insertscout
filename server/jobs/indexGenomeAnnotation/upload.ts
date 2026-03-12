import storageProvider from "@/lib/storage";
import fs from "fs/promises";
import path from "path";

export async function uploadIndexAndGz({
  annotationId,
  gzLocal,
  tbiLocal,
}: {
  annotationId: string;
  gzLocal: string;
  tbiLocal: string;
}) {
  const gzStat = await fs.stat(gzLocal);
  const tbiStat = await fs.stat(tbiLocal);

  const gzStore = await storageProvider.storeFile({
    uploadType: "reference_index",
    entityId: annotationId,
    originalFilename: path.basename(gzLocal),
    source: {
      kind: "path",
      path: gzLocal,
      sizeBytes: gzStat.size,
    },
  });

  const tbiStore = await storageProvider.storeFile({
    uploadType: "reference_index",
    entityId: annotationId,
    originalFilename: path.basename(tbiLocal),
    source: {
      kind: "path",
      path: tbiLocal,
      sizeBytes: tbiStat.size,
    },
  });

  return {
    gzPath: gzStore.storedPath,
    indexPath: tbiStore.storedPath,
  };
}
