import "dotenv/config";
import { Worker } from "bullmq";
import { redisConnection } from "../queue/redisConnection";
import runJob from "../jobs/execJob";
import { reconcileAnnotationIndexing } from "../jobs/indexGenomeAnnotation/reconcile";
import { loadHandlers, getHandler } from "../jobs/registry";
async function bootstrap() {
  console.log("Worker booting...");

  await loadHandlers(); // 🔥 REQUIRED

  await reconcileAnnotationIndexing();

  const worker = new Worker(
    "pipeline",
    async (bullJob) => {
      console.log("Received job:", bullJob.name, bullJob.id);

      await runJob({
        workerId: process.env.WORKER_ID ?? "worker-1",
        jobId: bullJob.data.jobId,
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

bootstrap();
