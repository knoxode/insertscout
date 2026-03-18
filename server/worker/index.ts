import "dotenv/config";
import { Worker } from "bullmq";
import { redisConnection } from "../queue/redisConnection";
import runJob from "../jobs/runJob";

async function bootstrap() {
  console.log("Worker booting...");

  const worker = new Worker(
    "pipeline",
    async (bullJob) => {
      console.log(JSON.stringify({
        level: "info",
        event: "worker.received",
        jobName: bullJob.name,
        jobId: bullJob.id,
        workerId: process.env.WORKER_ID ?? "worker-1",
        timestamp: new Date().toISOString(),
      }));

      await runJob({
        workerId: process.env.WORKER_ID ?? "worker-1",
        bullJob,
      });
    },
    { connection: redisConnection }
  );

  worker.on("failed", (job, err) => {
    console.error("FAILED:", job?.id, err);
  });

  worker.on("completed", (job) => {
    console.log("COMPLETED:", job.id);
  });

  console.log("Worker started");
}

bootstrap().catch((err) => {
  console.error("Worker bootstrap failed", err);
  process.exit(1);
});
