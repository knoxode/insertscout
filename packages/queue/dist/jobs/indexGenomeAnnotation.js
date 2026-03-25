import { jobQueue } from "../queues/jobQueue";
export async function enqueueIndexGenomeAnnotation(annotationId) {
    return jobQueue.add("indexGenomeAnnotation", {
        annotationId,
    });
}
