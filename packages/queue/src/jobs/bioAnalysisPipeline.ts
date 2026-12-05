import { jobQueue } from "../queues/jobQueue";

export async function enqueueBioAnalysisPipeline(jobId: string) {
  return jobQueue.add(
    "bio-analysis-pipeline",
    { jobId },
    {
      attempts: 3,
      backoff: {
        type: "exponential",
        delay: 1000,
      },
    },
  );
}
