import { db } from "../../db";
import { sampleUploads } from "../../schema";
import { eq } from "drizzle-orm";
import { SampleTransitionError } from "./types";
export async function markSampleReady(sampleId) {
    await db.transaction(async (tx) => {
        const sample = await tx.query.sampleUploads.findFirst({
            where: eq(sampleUploads.id, sampleId),
        });
        if (!sample) {
            throw new SampleTransitionError("Sample not found.");
        }
        if (sample.status !== "UPLOADING") {
            throw new SampleTransitionError("Only UPLOADING samples can transition to READY.");
        }
        await tx
            .update(sampleUploads)
            .set({ status: "READY" })
            .where(eq(sampleUploads.id, sampleId));
    });
}
