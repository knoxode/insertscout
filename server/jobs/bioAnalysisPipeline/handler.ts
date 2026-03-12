// server/jobs/bioAnalysisPipeline/handler.ts
import { registerHandler } from "../registry";
import type { JobContext } from "../types";
import { runLegacyPipeline } from "./impl";

/**
 * Register the handler under the name your producer will use.
 * Pick a stable name — e.g. "bio-analysis-pipeline".
 */
registerHandler("bio-analysis-pipeline", async (ctx: JobContext) => {
  // map ctx.payload into the shape your existing function expects.
  // Your original runJob expects { workerId, jobId, bullJob }.
  const jobId = ctx.payload.jobId ?? ctx.payload.job_id ?? ctx.payload.job; // defensive
  if (!jobId) {
    throw new Error("bio-analysis-pipeline requires jobId in payload");
  }

  return runLegacyPipeline({
    workerId: ctx.workerId,
    jobId,
    bullJob: ctx.bullJob,
  });
});
