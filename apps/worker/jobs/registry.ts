import type { JobHandler, JobName } from "@insertscout/core/jobs/types";

import { bioAnalysisPipelineHandler } from "./definitions/bioAnalysisPipeline";
import { indexGenomeAnnotationHandler } from "./definitions/indexGenomeAnnotation";
import { reconcileGenomeAnnotationIndexingHandler } from "./definitions/reconcileGenomeAnnoIdx";
import { deleteProjectHandler, deleteSampleHandler } from "./definitions/deletion";

type HandlerMap = {
  [K in JobName]: JobHandler<K>;
};

export const handlers: HandlerMap = {
  "bio-analysis-pipeline": bioAnalysisPipelineHandler,
  "index-genome-annotation": indexGenomeAnnotationHandler,
  "reconcile-genome-annotation-indexing": reconcileGenomeAnnotationIndexingHandler,
  "delete-project": deleteProjectHandler,
  "delete-sample": deleteSampleHandler
}

export function getHandler<T extends JobName>(name: T): JobHandler<T> {
  const handler = handlers[name];

  if (!handler) {
    throw new Error(`No handler registered for job "${name}"`);
  }

  return handler;
}
