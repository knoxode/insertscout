import { handlers, getHandler } from "./registry";
function serializeError(err) {
    if (err instanceof Error) {
        return {
            message: err.message,
            stack: err.stack,
            name: err.name,
        };
    }
    return { value: String(err) };
}
function isJobName(name) {
    return name in handlers;
}
export default async function runJob({ workerId, bullJob, }) {
    const jobNameRaw = bullJob.name;
    const jobId = bullJob.id;
    if (!isJobName(jobNameRaw)) {
        throw new Error(`Unknown job type: ${jobNameRaw}`);
    }
    const jobName = jobNameRaw; // now properly typed
    const handler = getHandler(jobName);
    const startTime = Date.now();
    console.log(JSON.stringify({
        level: "info",
        event: "job.start",
        jobName,
        jobId,
        workerId,
        attempt: bullJob.attemptsMade,
        timestamp: new Date().toISOString(),
    }));
    try {
        const result = await handler({
            workerId,
            bullJob,
            payload: bullJob.data,
        });
        const durationMs = Date.now() - startTime;
        console.log(JSON.stringify({
            level: "info",
            event: "job.success",
            jobName,
            jobId,
            workerId,
            durationMs,
            result, // ← important addition
            timestamp: new Date().toISOString(),
        }));
        return result;
    }
    catch (error) {
        const durationMs = Date.now() - startTime;
        console.error(JSON.stringify({
            level: "error",
            event: "job.failure",
            jobName,
            jobId,
            workerId,
            durationMs,
            error: serializeError(error),
            timestamp: new Date().toISOString(),
        }));
        throw error;
    }
}
