import { jobQueue } from "../queues/jobQueue";

export default async function deleteSampleUploads(sampleId: string) {
  await jobQueue.add(
    "delete-sample",
    { sampleId },
    {
      jobId: `delete-sample-${sampleId}`,
      attempts: 3,
      backoff: {
        type: "exponential",
        delay: 1000,
      },
    }
  );

}
