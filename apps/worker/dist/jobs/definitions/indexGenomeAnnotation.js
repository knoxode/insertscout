import { indexGenomeAnnotationOrchestrator } from "../indexGenomeAnnotation/orchestrator";
export const indexGenomeAnnotationHandler = async ({ payload, workerId, bullJob }) => {
    return indexGenomeAnnotationOrchestrator({
        annotationId: payload.annotationId,
        workerId,
        bullJob,
    });
};
