import type { JobHandler, JobName } from "@insertscout/core/jobs/types";
export declare function withLogging<T extends JobName>(name: T, handler: JobHandler<T>): JobHandler<T>;
