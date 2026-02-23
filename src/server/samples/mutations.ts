import { db } from "@/src/lib/db";
import { sampleUploads } from "@/src/db/schema";
import { eq } from "drizzle-orm";
import { SampleTransitionError } from "@/src/server/samples/types";

/* =========================
   Update Sample Metadata
   ========================= */

export async function updateSampleMetadata(
  sampleId: string,
  data: {
    originalFilename?: string;
  },
) {
  await db
    .update(sampleUploads)
    .set(data)
    .where(eq(sampleUploads.id, sampleId));
}

/* =========================
   Finalize Deletion (Hard Delete)
   ========================= */

export async function finalizeSampleDeletion(sampleId: string) {
  await db.transaction(async (tx) => {
    const sample = await tx.query.sampleUploads.findFirst({
      where: eq(sampleUploads.id, sampleId),
    });

    if (!sample) {
      throw new SampleTransitionError("Sample not found.");
    }

    if (sample.status !== "DELETING") {
      throw new SampleTransitionError(
        "Sample must be in DELETING state before final removal.",
      );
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
