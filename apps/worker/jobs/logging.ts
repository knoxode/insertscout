import type { JobHandler, JobName, JobContext } from "@insertscout/core/jobs/types";

export function withLogging<T extends JobName>(
  name: T,
  handler: JobHandler<T>
): JobHandler<T> {
  return async (ctx: JobContext<T>) => {
    const start = Date.now();

    console.info("[job:start]", {
      job: name,
      payload: ctx.payload,
      workerId: ctx.workerId,
    });

    try {
      const result = await handler(ctx);

      console.info("[job:success]", {
        job: name,
        durationMs: Date.now() - start,
        result,
      });

      return result;
    } catch (error) {
      console.error("[job:error]", {
        job: name,
        durationMs: Date.now() - start,
        error: error instanceof Error ? error.message : error,
      });

      throw error;
    }
  };
}
