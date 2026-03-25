import { Queue } from "bullmq";
import { redisConnection } from "../connection/redis";
export const JOB_QUEUE_NAME = "jobs";
export const jobQueue = new Queue(JOB_QUEUE_NAME, {
    connection: redisConnection,
    defaultJobOptions: {
        attempts: 3,
        backoff: {
            type: "exponential",
            delay: 30_000,
        },
        removeOnComplete: 1000,
        removeOnFail: 1000,
    },
    prefix: "insertscout",
});
