import { db } from "../../db";
import { combinedFastaCache } from "../../schema";
import { eq } from "drizzle-orm";
export async function markCombinedReferenceFailed(id) {
    await db
        .update(combinedFastaCache)
        .set({ status: "FAILED" })
        .where(eq(combinedFastaCache.id, id));
}
