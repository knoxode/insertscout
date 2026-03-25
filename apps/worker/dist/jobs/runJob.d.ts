import type { Job } from "bullmq";
export default function runJob({ workerId, bullJob, }: {
    workerId: string;
    bullJob: Job;
}): Promise<void | import("@insertscout/core/jobs/types").IndexResult | Pick<import("@insertscout/core/jobs/types").CascadeResult, "deletedProjects" | "deletedJobs" | "deletedJobRuns" | "deletedArtifacts"> | Pick<import("@insertscout/core/jobs/types").CascadeResult, "deletedJobs" | "deletedJobRuns" | "deletedArtifacts" | "deletedSamples">>;
