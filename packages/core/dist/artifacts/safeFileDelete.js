import { storageProvider } from "@insertscout/storage";
export async function safeDelete(filePath, FS_DELETE_RETRIES, FS_DELETE_RETRY_MS) {
    for (let i = 0; i < FS_DELETE_RETRIES; i++) {
        try {
            await storageProvider.delete(filePath);
            return { ok: true };
        }
        catch (err) {
            if (err.code === "ENOENT") {
                // already gone
                return { ok: true, missing: true };
            }
            if (i === FS_DELETE_RETRIES - 1) {
                return { ok: false, error: err };
            }
            await new Promise((res) => setTimeout(res, FS_DELETE_RETRY_MS));
        }
    }
    return { ok: false, error: new Error("unknown") };
}
