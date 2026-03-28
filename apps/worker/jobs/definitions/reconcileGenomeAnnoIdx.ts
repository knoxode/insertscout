import type { JobHandler } from "@insertscout/core/jobs/types";
import { reconcileAnnotationIndexing } from "../indexGenomeAnnotation/reconcile";

export const reconcileGenomeAnnotationIndexingHandler: JobHandler<
  "reconcile-genome-annotation-indexing"
> = async () => {
  return reconcileAnnotationIndexing();
};
