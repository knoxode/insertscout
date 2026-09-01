import { jobQueue } from "@insertscout/queue";

const jobId = "index-annotation-744560d1-77d1-4a84-860b-b3251b663fab";

const job = await jobQueue.getJob(jobId);

if (!job) {
  console.log("Job does not exist");
} else {
  console.log({
    id: job.id,
    name: job.name,
    state: await job.getState(),
    attemptsMade: job.attemptsMade,
    failedReason: job.failedReason,
    processedOn: job.processedOn,
    finishedOn: job.finishedOn,
  });
}

await jobQueue.close();
