import { jobQueue } from "../queues/jobQueue";

export async function enqueueIndexGenomeAnnotation(annotationId: string) {
  return jobQueue.add("indexGenomeAnnotation", {
    annotationId,
  });
}
