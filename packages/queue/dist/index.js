// src/connection/redis.ts
function getEnv(name, fallback) {
  const value = process.env[name] ?? fallback;
  if (value === void 0) {
    throw new Error(`Missing required env var: ${name}`);
  }
  return value;
}
var redisConnection = {
  host: getEnv("REDIS_HOST", "localhost"),
  port: Number(getEnv("REDIS_PORT", "6379")),
  password: process.env.REDIS_PASSWORD,
  maxRetriesPerRequest: null
};

// src/queues/jobQueue.ts
import { Queue } from "bullmq";
var JOB_QUEUE_NAME = "jobs";
var jobQueue = new Queue(JOB_QUEUE_NAME, {
  connection: redisConnection,
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: "exponential",
      delay: 3e4
    },
    removeOnComplete: 1e3,
    removeOnFail: 1e3
  },
  prefix: "insertscout"
});

// src/jobs/indexGenomeAnnotation.ts
async function enqueueIndexGenomeAnnotation(annotationId) {
  return jobQueue.add("indexGenomeAnnotation", {
    annotationId
  });
}

// src/index.ts
import { Job } from "bullmq";
export {
  JOB_QUEUE_NAME,
  Job,
  enqueueIndexGenomeAnnotation,
  jobQueue,
  redisConnection
};
