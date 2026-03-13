import { registerHandler } from "../registry";
import type { JobContext } from "../types";
import { indexGenomeAnnotationOrchestrator } from "./orchestrator";

registerHandler("index-genome-annotation", async (ctx: JobContext) => {
  const annotationId = ctx.payload.annotationId;

  if (!annotationId || typeof annotationId !== "string") {
    throw new Error("index-genome-annotation requires payload.annotationId");
  }

  return indexGenomeAnnotationOrchestrator({
    annotationId,
    workerId: ctx.workerId,
    bullJob: ctx.bullJob,
  });
});
