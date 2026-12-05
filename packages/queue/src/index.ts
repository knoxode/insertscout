export { redisConnection } from "./connection/redis";
export { jobQueue, JOB_QUEUE_NAME } from "./queues/jobQueue";
export { getQueueHealth, type QueueHealth } from "./health";

// job APIs (important)
export { enqueueIndexGenomeAnnotation } from "./jobs/indexGenomeAnnotation";
export { enqueueBioAnalysisPipeline } from "./jobs/bioAnalysisPipeline";
export { default as enqueueDeleteSample } from "./jobs/deleteSamples";

export { Job } from "bullmq";
