import "dotenv/config";
import { Worker } from "bullmq";
import { redisConnection, JOB_QUEUE_NAME } from "@insertscout/queue";
import runJob from "../jobs/runJob";

async function bootstrap() {
  console.log("Worker booting...");

  const workerId = process.env.WORKER_ID ?? "worker-1";

  if (!process.env.WORKER_ID) {
    console.log(`WORKER_ID Environmental variable not set. Falling back to default...`);
  };

  console.log(`WORKER_ID: ${workerId}`);

  const worker = new Worker(
    JOB_QUEUE_NAME,
    async (bullJob) => {
      console.log(JSON.stringify({
        level: "info",
        event: "worker.received",
        jobName: bullJob.name,
        jobId: bullJob.id,
        workerId,
        timestamp: new Date().toISOString(),
      }));

      await runJob({
        workerId,
        bullJob,
      });
    },
    {
      connection: redisConnection,
      prefix: "insertscout",
      concurrency: Number(process.env.WORKER_CONCURRENCY ?? 4),
    }
  );

  worker.on("failed", (job, err) => {
    console.error(JSON.stringify({
      level: "error",
      event: "worker.failed",
      jobId: job?.id,
      jobName: job?.name,
      error: err.message,
      workerId,
    }));
  });

  worker.on("completed", (job) => {
    console.log(JSON.stringify({
      level: "info",
      event: "worker.completed",
      jobId: job.id,
      jobName: job.name,
      workerId,
    }));
  });

  console.log("Worker started");
}

bootstrap().catch((err) => {
  console.error("Worker bootstrap failed", err);
  process.exit(1);
});
