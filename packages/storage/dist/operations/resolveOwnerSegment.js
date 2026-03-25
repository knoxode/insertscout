import { sanitizeSegment } from "./sanitizeSegment";
export function resolveOwnerSegment(input) {
    switch (input.uploadType) {
        case "sample":
            if (!input.projectId)
                throw new Error("Sample uploads require projectId");
            return sanitizeSegment(input.projectId);
        case "combined_reference":
            if (!input.userId)
                throw new Error("Combined reference uploads require userId");
            return sanitizeSegment(input.userId);
        case "genome":
        case "annotation":
        case "tdna":
            if (!input.userId)
                throw new Error("Reference uploads require userId");
            return sanitizeSegment(input.userId);
        case "job_artifact": {
            if (!input.projectId) {
                throw new Error("Job artifact uploads require projectId");
            }
            if (!input.jobRunId) {
                throw new Error("Job artifact uploads require jobRunId");
            }
            const project = sanitizeSegment(input.projectId);
            const runId = sanitizeSegment(input.jobRunId);
            return `${project}/${runId}`;
        }
        default:
            throw new Error(`Unhandled uploadType: ${input.uploadType}`);
    }
}
