import { db } from "../../db";
import { combinedFastaCache } from "../../schema";
import { eq } from "drizzle-orm";
export async function markCombinedReferenceReady(id, data) {
    const [updated] = await db
        .update(combinedFastaCache)
        .set({
        ...data,
        status: "READY",
    })
        .where(eq(combinedFastaCache.id, id))
        .returning();
    return updated;
}
