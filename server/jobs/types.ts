// server/jobs/types.ts
import type { Job as BullJob } from "bullmq";

export type JobPayload = Record<string, any>;

export type JobContext = {
  bullJob: BullJob;
  payload: JobPayload;
  workerId: string;
};

export type JobHandler = (ctx: JobContext) => Promise<any>;
