import type { JobHandler } from "@insertscout/core/jobs/types";
import { indexGenomeAnnotationOrchestrator } from "../indexGenomeAnnotation/orchestrator";

export const indexGenomeAnnotationHandler: JobHandler<"index-genome-annotation"> =
  async ({ payload, workerId, bullJob }) => {
    return indexGenomeAnnotationOrchestrator({
      annotationId: payload.annotationId,
      workerId,
      bullJob,
    });
  };

