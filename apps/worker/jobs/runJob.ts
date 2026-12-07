import { handlers, getHandler } from "./registry";
import type { JobName } from "@insertscout/core/jobs/types";
import type { Job } from "bullmq";
import { serializeError } from "@insertscout/logger";
import { runWithLogContext } from "@insertscout/logger";
import { logger } from "../worker/logger";

function isJobName(name: string): name is JobName {
  return name in handlers;
}

export default async function runJob({
  workerId,
  bullJob,
}: {
  workerId: string;
  bullJob: Job;
}) {
  const jobNameRaw = bullJob.name;
  const jobId = bullJob.id;

  if (!isJobName(jobNameRaw)) {
    throw new Error(`Unknown job type: ${jobNameRaw}`);
  }

  const jobName = jobNameRaw; // now properly typed
  const handler = getHandler(jobName);
  const log = logger.child({ jobName, jobId, workerId });

  const startTime = Date.now();

  log.info(
    {
      event: "job.start",
      attempt: bullJob.attemptsMade,
    },
    "Job started",
  );

  try {
    const result = await runWithLogContext(
      { jobName, jobId, workerId },
      () =>
        handler({
          workerId,
          bullJob,
          payload: bullJob.data,
        }),
    );

    log.info(
      {
        event: "job.success",
        durationMs: Date.now() - startTime,
        result,
      },
      "Job succeeded",
    );

    return result;
  } catch (error) {
    log.error(
      {
        event: "job.failure",
        durationMs: Date.now() - startTime,
        err: serializeError(error),
      },
      "Job failed",
    );

    throw error;
  }
}
