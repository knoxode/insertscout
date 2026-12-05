import { sampleUploads } from "../../schema";
import { db } from "../../db";
import { eq, isNull, and } from "drizzle-orm";
import { SampleTransitionError } from "../samples/types";

export async function deleteSampleUpload(
  sampleId: string
): Promise<string | null> {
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
      status: "DELETING",
    })
    .where(
      and(
        eq(sampleUploads.id, sampleId),
        isNull(sampleUploads.deletedAt),
        isNull(sampleUploads.deletionRequestedAt),
      )
    )
    .returning({ id: sampleUploads.id });

  return result?.id ?? null;
}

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
