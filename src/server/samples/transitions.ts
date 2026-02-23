import { db } from "@/src/lib/db";
import { sampleUploads } from "@/src/db/schema";
import { eq } from "drizzle-orm";
import { SampleTransitionError } from "./types";

/* =========================
   Mark Sample READY
   ========================= */

export async function markSampleReady(sampleId: string) {
  await db.transaction(async (tx) => {
    const sample = await tx.query.sampleUploads.findFirst({
      where: eq(sampleUploads.id, sampleId),
    });

    if (!sample) {
      throw new SampleTransitionError("Sample not found.");
    }

    if (sample.status !== "UPLOADING") {
      throw new SampleTransitionError(
        "Only UPLOADING samples can transition to READY.",
      );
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

export async function markSampleFailed(sampleId: string) {
  await db.transaction(async (tx) => {
    const sample = await tx.query.sampleUploads.findFirst({
      where: eq(sampleUploads.id, sampleId),
    });

    if (!sample) {
      throw new SampleTransitionError("Sample not found.");
    }

    if (sample.status !== "UPLOADING") {
      throw new SampleTransitionError(
        "Only UPLOADING samples can transition to FAILED.",
      );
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

export async function requestSampleDeletion(sampleId: string) {
  await db.transaction(async (tx) => {
    const sample = await tx.query.sampleUploads.findFirst({
      where: eq(sampleUploads.id, sampleId),
    });

    if (!sample) {
      throw new SampleTransitionError("Sample not found.");
    }

    if (sample.status === "DELETED") {
      throw new SampleTransitionError("Sample already deleted.");
    }

    await tx
      .update(sampleUploads)
      .set({
        status: "DELETING",
        deletionRequestedAt: new Date(),
      })
      .where(eq(sampleUploads.id, sampleId));
  });
}
