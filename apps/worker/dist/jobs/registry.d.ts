import type { JobHandler, JobName } from "@insertscout/core/jobs/types";
type HandlerMap = {
    [K in JobName]: JobHandler<K>;
};
export declare const handlers: HandlerMap;
export declare function getHandler<T extends JobName>(name: T): JobHandler<T>;
export {};
