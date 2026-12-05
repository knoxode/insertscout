import { deleteSampleUpload } from "@insertscout/db/operations/deletion";
import { enqueueDeleteSample } from "@insertscout/queue";

export async function requestSampleDeletion(sampleId: string) {
  const startTime = Date.now();

  const transitioned = await deleteSampleUpload(sampleId);

  if (!transitioned) {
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

  await enqueueDeleteSample(sampleId);

  console.log(JSON.stringify({
    level: "info",
    event: "sample.deletion.enqueued",
    sampleId,
    jobId: `delete-sample-${sampleId}`,
    durationMs: Date.now() - startTime,
    timestamp: new Date().toISOString(),
  }));
}
