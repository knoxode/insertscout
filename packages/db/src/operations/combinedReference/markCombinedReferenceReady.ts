import { db } from "../../db";
import { combinedFastaCache } from "../../schema";

import { eq } from "drizzle-orm";

export async function markCombinedReferenceReady(
  id: string,
  data: {
    fastaPath: string;
    fastaIndexPath: string;
    cassetteLength: number;
    originalPlasmidLength: number;
    backboneStart: number;
    plasmidRotationOffset: number;
  }
) {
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
