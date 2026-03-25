import type { Job as BullJob } from "bullmq";
export declare function runLegacyPipeline({ workerId, jobId, bullJob, }: {
    workerId: string;
    jobId: string;
    bullJob: BullJob;
}): Promise<void>;
