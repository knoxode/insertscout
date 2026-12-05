import { eq } from "drizzle-orm";
import { db } from "../../db";
import { combinedFastaCache } from "../../schema";

/**
 * Delete a cached combined reference so the next pipeline run rebuilds it.
 * Used by the admin panel when a build is stuck in FAILED.
 */
export async function resetCombinedReference(id: string) {
  const [row] = await db
    .delete(combinedFastaCache)
    .where(eq(combinedFastaCache.id, id))
    .returning({ id: combinedFastaCache.id });

  return row ?? null;
}
