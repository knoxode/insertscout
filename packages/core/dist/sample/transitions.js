import { db } from "@insertscout/db";
import { sampleUploads } from "@insertscout/db/schema";
import { eq, isNull, and } from "drizzle-orm";
import { pipelineQueue } from "server/queue/pipelineQueue";
import { SampleTransitionError } from "./types";
/* =========================
   Mark Sample READY
   ========================= */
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
/* =========================
   Mark Sample FAILED
   ========================= */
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
/* =========================
   Request Deletion
   ========================= */
export async function requestSampleDeletion(sampleId) {
    const startTime = Date.now();
    const now = new Date();
    console.log(JSON.stringify({
        level: "info",
        event: "sample.deletion.requested",
        sampleId,
        timestamp: now.toISOString(),
    }));
    const [sample] = await db
        .update(sampleUploads)
        .set({
        deletionRequestedAt: now,
    })
        .where(and(eq(sampleUploads.id, sampleId), isNull(sampleUploads.deletedAt), isNull(sampleUploads.deletionRequestedAt)))
        .returning({ id: sampleUploads.id });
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
    await pipelineQueue.add("delete-sample", { sampleId }, {
        jobId: `delete-sample-${sampleId}`,
        attempts: 3,
        backoff: {
            type: "exponential",
            delay: 1000,
        },
    });
    console.log(JSON.stringify({
        level: "info",
        event: "sample.deletion.enqueued",
        sampleId,
        jobId: `delete-sample-${sampleId}`,
        durationMs: Date.now() - startTime,
        timestamp: new Date().toISOString(),
    }));
}
