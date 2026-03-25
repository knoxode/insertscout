export { redisConnection } from "./connection/redis";
export { jobQueue, JOB_QUEUE_NAME } from "./queues/jobQueue";

// job APIs (important)
export { enqueueIndexGenomeAnnotation } from "./jobs/indexGenomeAnnotation";

export { Job } from "bullmq";
