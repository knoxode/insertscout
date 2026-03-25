import { db } from "../../db";
import { combinedFastaCache } from "../../schema";
import { eq } from "drizzle-orm";
export async function waitForCombinedReferenceReady(id) {
    const MAX_ATTEMPTS = 30;
    const INTERVAL_MS = 1000;
    for (let i = 0; i < MAX_ATTEMPTS; i++) {
        const row = await db.query.combinedFastaCache.findFirst({
            where: eq(combinedFastaCache.id, id),
        });
        if (!row) {
            throw new Error(`Combined reference ${id} disappeared`);
        }
        if (row.status === "READY")
            return row;
        if (row.status === "FAILED") {
            throw new Error(`Combined reference ${id} failed`);
        }
        await new Promise((r) => setTimeout(r, INTERVAL_MS));
    }
    throw new Error(`Timeout waiting for combined reference ${id}`);
}
