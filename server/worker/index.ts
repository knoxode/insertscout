import "dotenv/config";
import { Worker } from "bullmq";
import { redisConnection } from "../queue/redisConnection";
import runJob from "../jobs/execJob";
import { reconcileAnnotationIndexing } from "../jobs/indexGenomeAnnotation/reconcile";

async function bootstrap() {
  console.log("Worker booting...");

  await reconcileAnnotationIndexing();

  new Worker(
    "pipeline",
    async (bullJob) => {
      await runJob({
        workerId: process.env.WORKER_ID ?? "worker-1",
        jobId: bullJob.data.jobId,
        bullJob,
      });
    },
    {
      connection: redisConnection,
      concurrency: 1,
      lockDuration: 60 * 60 * 1000,
      maxStalledCount: 3,
      stalledInterval: 30 * 1000,
    }
  );

  console.log("Worker started");
  console.log("CWD:", process.cwd());
}

bootstrap();
