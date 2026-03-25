import { deleteArtifactById } from "@insertscout/db/operations/deletion";
import { safeDelete as safeFileDelete } from "./safeFileDelete";
export async function deleteArtifactByIdCore(artifactId) {
    const dbDeleteResult = await deleteArtifactById(artifactId);
    if (!dbDeleteResult) {
        throw new Error(`[CORE - deleteArtifactByIdCore]: Storage Layer failure.`);
    }
    // 3. Delete file
    const res = await safeFileDelete(dbDeleteResult, 3, 500);
    if (!res.ok) {
        throw new Error(`Failed to delete ${dbDeleteResult}`);
    }
}
