import "dotenv/config";
import { Worker } from "bullmq";
import { redisConnection, JOB_QUEUE_NAME } from "@insertscout/queue";
import runJob from "../jobs/runJob";
import { registerIndexGenomeAnnotationSchedulers } from "../jobs/schedulers/idxGenomeAnno";

import {
  requireEnv,
  requireNumberEnv,
} from "@insertscout/core/container-entrypoint-helpers/env-vars";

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
  //Hello message
  console.log("Worker booting...");

  const env = validateEnv();

  //Checking env vars - should probably introduce an invalid var exit point here.
  if (!process.env.WORKER_ID) {
    console.log(
      `WORKER_ID Environmental variable not set. Falling back to default...`,
    );
  }

  console.log(`WORKER_ID: ${env.WORKER_ID}`);

  // Register background reconciliation schedulers
  await registerIndexGenomeAnnotationSchedulers();

  // Start worker to process queued jobs
  const worker = new Worker(
    JOB_QUEUE_NAME,
    async (bullJob) => {
      console.log(
        JSON.stringify({
          level: "info",
          event: "worker.received",
          jobName: bullJob.name,
          jobId: bullJob.id,
          workerId: env.WORKER_ID,
          timestamp: new Date().toISOString(),
        }),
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
    console.error(
      JSON.stringify({
        level: "error",
        event: "worker.failed",
        jobId: job?.id,
        jobName: job?.name,
        error: err.message,
        workerId: env.WORKER_ID,
      }),
    );
  });

  worker.on("completed", (job) => {
    console.log(
      JSON.stringify({
        level: "info",
        event: "worker.completed",
        jobId: job.id,
        jobName: job.name,
        workerId: env.WORKER_ID,
      }),
    );
  });

  console.log("Worker started");
}

bootstrap().catch((err) => {
  console.error("Worker bootstrap failed", err);
  process.exit(1);
});
