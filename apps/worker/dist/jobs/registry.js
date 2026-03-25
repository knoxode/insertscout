import { bioAnalysisPipelineHandler } from "./definitions/bioAnalysisPipeline";
import { indexGenomeAnnotationHandler } from "./definitions/indexGenomeAnnotation";
import { deleteProjectHandler, deleteSampleHandler } from "./definitions/deletion";
export const handlers = {
    "bio-analysis-pipeline": bioAnalysisPipelineHandler,
    "index-genome-annotation": indexGenomeAnnotationHandler,
    "delete-project": deleteProjectHandler,
    "delete-sample": deleteSampleHandler
};
export function getHandler(name) {
    const handler = handlers[name];
    if (!handler) {
        throw new Error(`No handler registered for job "${name}"`);
    }
    return handler;
}
