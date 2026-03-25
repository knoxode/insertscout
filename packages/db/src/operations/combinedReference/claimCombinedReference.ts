import { db } from "../../db";
import { combinedFastaCache } from "../../schema";

import { eq } from "drizzle-orm";

export type ClaimResult =
  | { kind: "claimed" }
  | { kind: "ready"; row: typeof combinedFastaCache.$inferSelect }
  | { kind: "building"; row: typeof combinedFastaCache.$inferSelect };

export async function claimCombinedReference({
  id,
  genomeAssemblyId,
  plasmidAssemblyId,
}: {
  id: string;
  genomeAssemblyId: string;
  plasmidAssemblyId: string;
}): Promise<ClaimResult> {
  try {
    await db.insert(combinedFastaCache).values({
      id,
      genomeAssemblyId,
      plasmidAssemblyId,
      checksum: id,

      fastaPath: "",
      fastaIndexPath: "",

      cassetteLength: 0,
      originalPlasmidLength: 0,
      backboneStart: 0,
      plasmidRotationOffset: 0,

      status: "BUILDING",
    });

    return { kind: "claimed" };
  } catch {
    const existing = await db.query.combinedFastaCache.findFirst({
      where: eq(combinedFastaCache.id, id),
    });

    if (!existing) {
      throw new Error(`Combined reference ${id} disappeared after insert race`);
    }

    if (existing.status === "READY") {
      return { kind: "ready", row: existing };
    }

    return { kind: "building", row: existing };
  }
}
