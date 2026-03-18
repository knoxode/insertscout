import type { JobHandler } from "../types";
import { runLegacyPipeline } from "../../jobs/bioAnalysisPipeline/impl";

export const bioAnalysisPipelineHandler: JobHandler<"bio-analysis-pipeline"> =
  async ({ payload, workerId, bullJob }) => {
    return runLegacyPipeline({
      workerId,
      jobId: payload.jobId,
      bullJob,
    });
  };
