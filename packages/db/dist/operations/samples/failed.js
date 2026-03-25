import { db } from "../../db";
import { sampleUploads } from "../../schema";
import { eq } from "drizzle-orm";
import { SampleTransitionError } from "./types";
export async function markSampleFailed(sampleId) {
    await db.transaction(async (tx) => {
        const sample = await tx.query.sampleUploads.findFirst({
            where: eq(sampleUploads.id, sampleId),
        });
        if (!sample) {
            throw new SampleTransitionError("Sample not found.");
        }
        if (sample.status !== "UPLOADING") {
            throw new SampleTransitionError("Only UPLOADING samples can transition to FAILED.");
        }
        await tx
            .update(sampleUploads)
            .set({ status: "FAILED" })
            .where(eq(sampleUploads.id, sampleId));
    });
}
