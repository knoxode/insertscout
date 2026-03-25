import { Queue } from "bullmq";
import { redisConnection } from "./redisConnection";
export const pipelineQueue = new Queue("pipeline", {
    connection: redisConnection,
});
