import { deleteSampleUpload } from "@insertscout/db/operations/deletion";
import { enqueueDeleteSample } from "@insertscout/queue";
import { logger } from "@insertscout/logger";

export async function requestSampleDeletion(sampleId: string) {
  const startTime = Date.now();

  const transitioned = await deleteSampleUpload(sampleId);

  if (!transitioned) {
    logger.info(
      {
        event: "sample.deletion.noop",
        sampleId,
        reason: "already_deleted_or_already_requested",
        durationMs: Date.now() - startTime,
      },
      "Sample deletion skipped",
    );

    return;
  }

  logger.info(
    {
      event: "sample.deletion.transitioned",
      sampleId,
      durationMs: Date.now() - startTime,
    },
    "Sample marked for deletion",
  );

  await enqueueDeleteSample(sampleId);

  logger.info(
    {
      event: "sample.deletion.enqueued",
      sampleId,
      jobId: `delete-sample-${sampleId}`,
      durationMs: Date.now() - startTime,
    },
    "Sample deletion enqueued",
  );
}
