import { storageProvider } from "@insertscout/storage";
import fs from "fs/promises";
export async function uploadIndexAndGz({ entityId, userId, baseFilename, gzLocal, tbiLocal, }) {
    const gzStat = await fs.stat(gzLocal);
    const tbiStat = await fs.stat(tbiLocal);
    console.info("[index upload] starting", {
        entityId,
        userId,
        baseFilename,
        gzLocal,
        tbiLocal,
    });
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
    console.info("[index upload] completed", {
        gzStoredPath: gzStore.storedPath,
        tbiStoredPath: tbiStore.storedPath,
    });
    return {
        gzPath: gzStore.storedPath,
        indexPath: tbiStore.storedPath,
    };
}
