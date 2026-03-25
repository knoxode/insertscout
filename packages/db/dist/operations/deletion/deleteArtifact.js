import { db } from "../../db";
import { artifacts } from "../../schema";
import { eq } from "drizzle-orm";
import { safeDBDelete } from "./_internal/safeDBDelete";
export async function deleteArtifactById(artifactId) {
    // 1. Claim deletion (idempotency gate)
    const didDelete = await safeDBDelete(artifacts, artifacts.id, artifacts.deletedAt, artifactId);
    if (!didDelete)
        return;
    // 2. Fetch path AFTER claiming
    const art = await db
        .select({ path: artifacts.path })
        .from(artifacts)
        .where(eq(artifacts.id, artifactId))
        .limit(1)
        .then(rows => rows[0]);
    if (!art)
        return;
    return art.path;
}
