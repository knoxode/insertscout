import { db } from "../../db";
import { combinedFastaCache } from "../../schema";
import { eq } from "drizzle-orm";
export async function claimCombinedReference({ id, genomeAssemblyId, plasmidAssemblyId, }) {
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
    }
    catch {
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
