import { runLegacyPipeline } from "../../jobs/bioAnalysisPipeline/impl";
export const bioAnalysisPipelineHandler = async ({ payload, workerId, bullJob }) => {
    return runLegacyPipeline({
        workerId,
        jobId: payload.jobId,
        bullJob,
    });
};
