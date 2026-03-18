import { Job } from "bullmq";
import { getHandler, loadHandlers } from "./registry";
import { JobContext } from "./types";

let handlersLoaded = false;

export default async function runJob(opts: {
  workerId: string;
  jobId?: string;
  bullJob: Job;
}) {
  const { workerId, bullJob } = opts;

  // lazily load to keep startup faster / simpler
  if (!handlersLoaded) {
    await loadHandlers();
    handlersLoaded = true;
  }

  const jobType = bullJob.data?.type || bullJob.name;
  if (!jobType) {
    throw new Error("Missing job type");
  }

  const handler = getHandler(jobType);
  if (!handler) {
    throw new Error(`No handler registered for job type: ${jobType}`);
  }

  const ctx: JobContext = {
    bullJob,
    payload: bullJob.data ?? {},
    workerId,
  };

  // call the registered handler
  return handler(ctx);
}
