import "dotenv/config";
import { Worker } from "bullmq";
import { redisConnection, JOB_QUEUE_NAME } from "@insertscout/queue";
import { serializeError } from "@insertscout/logger";
import runJob from "../jobs/runJob";
import { registerIndexGenomeAnnotationSchedulers } from "../jobs/schedulers/idxGenomeAnno";

import {
  requireEnv,
  requireNumberEnv,
} from "@insertscout/core/container-entrypoint-helpers/env-vars";
import { logger } from "./logger";

function validateEnv() {
  return {
    DATABASE_URL: requireEnv("DATABASE_URL"),
    PUBLIC_API_BASE: requireEnv("PUBLIC_API_BASE"),
    REDIS_HOST: requireEnv("REDIS_HOST"),
    REDIS_PORT: requireNumberEnv("REDIS_PORT"),
    REDIS_PASSWORD: requireEnv("REDIS_PASSWORD"),
    STORAGE_LOC: requireEnv("STORAGE_LOC"),
    WORKER_WEBHOOK_TOKEN: requireEnv("WORKER_WEBHOOK_TOKEN"),
    WORKER_CONCURRENCY: requireNumberEnv("WORKER_CONCURRENCY"),
    PIPELINE_THREADS: requireNumberEnv("PIPELINE_THREADS"),
    WORKER_ID: process.env.WORKER_ID ?? "worker-1",
  };
}

async function bootstrap() {
  logger.info("Worker booting");

  const env = validateEnv();
  const log = logger.child({ workerId: env.WORKER_ID });

  if (!process.env.WORKER_ID) {
    log.warn("WORKER_ID is not set; falling back to the default");
  }

  // Register background reconciliation schedulers
  await registerIndexGenomeAnnotationSchedulers();

  // Start worker to process queued jobs
  const worker = new Worker(
    JOB_QUEUE_NAME,
    async (bullJob) => {
      log.info(
        {
          event: "worker.received",
          jobName: bullJob.name,
          jobId: bullJob.id,
        },
        "Job received",
      );

      await runJob({
        workerId: env.WORKER_ID,
        bullJob,
      });
    },
    {
      connection: redisConnection,
      prefix: "insertscout",
      concurrency: Number(process.env.WORKER_CONCURRENCY ?? 4),
    },
  );

  worker.on("failed", (job, err) => {
    log.error(
      {
        event: "worker.failed",
        jobId: job?.id,
        jobName: job?.name,
        err: serializeError(err),
      },
      "Job failed",
    );
  });

  worker.on("completed", (job) => {
    log.info(
      {
        event: "worker.completed",
        jobId: job.id,
        jobName: job.name,
      },
      "Job completed",
    );
  });

  log.info("Worker started");
}

bootstrap().catch((err) => {
  logger.error({ err: serializeError(err) }, "Worker bootstrap failed");
  process.exit(1);
});
