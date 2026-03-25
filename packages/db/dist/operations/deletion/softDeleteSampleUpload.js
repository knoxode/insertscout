import { sampleUploads } from "../../schema";
import { db } from "../../db";
import { eq, isNull, and } from "drizzle-orm";
import { SampleTransitionError } from "../samples/types";
export async function deleteSampleUpload(sampleId) {
    const now = new Date();
    console.log(JSON.stringify({
        level: "info",
        event: "sample.deletion.requested",
        sampleId,
        timestamp: now.toISOString(),
    }));
    const [result] = await db
        .update(sampleUploads)
        .set({
        deletionRequestedAt: now,
    })
        .where(and(eq(sampleUploads.id, sampleId), isNull(sampleUploads.deletedAt), isNull(sampleUploads.deletionRequestedAt)))
        .returning({ id: sampleUploads.id });
    if (!result) {
        throw new SampleTransitionError(`[DB: deleteSampleUpload] SampleTransitionError for sample: ${sampleId}`);
    }
    return result.id;
}
export async function requestSampleDeletion(sampleId) {
    const startTime = Date.now();
    const sample = deleteSampleUpload(sampleId);
    if (!sample) {
        console.log(JSON.stringify({
            level: "info",
            event: "sample.deletion.noop",
            sampleId,
            reason: "already_deleted_or_already_requested",
            durationMs: Date.now() - startTime,
            timestamp: new Date().toISOString(),
        }));
        return;
    }
    console.log(JSON.stringify({
        level: "info",
        event: "sample.deletion.transitioned",
        sampleId,
        durationMs: Date.now() - startTime,
        timestamp: new Date().toISOString(),
    }));
    // enqueue ONLY if we won the transition
    const sampleDeletionJob = await deleteSampleUpload(sampleId);
    console.log(JSON.stringify({
        level: "info",
        event: "sample.deletion.enqueued",
        sampleId,
        jobId: `delete-sample-${sampleId}`,
        durationMs: Date.now() - startTime,
        timestamp: new Date().toISOString(),
    }));
}
export async function finalizeSampleDeletion(sampleId) {
    await db.transaction(async (tx) => {
        const sample = await tx.query.sampleUploads.findFirst({
            where: eq(sampleUploads.id, sampleId),
        });
        if (!sample) {
            throw new SampleTransitionError("Sample not found.");
        }
        if (sample.status !== "DELETING") {
            throw new SampleTransitionError("Sample must be in DELETING state before final removal.");
        }
        await tx
            .update(sampleUploads)
            .set({
            status: "DELETED",
            deletedAt: new Date(),
        })
            .where(eq(sampleUploads.id, sampleId));
    });
}
