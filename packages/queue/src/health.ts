import { jobQueue } from "./queues/jobQueue";

export type QueueHealth = {
  redis: {
    ok: boolean;
    latencyMs: number | null;
    error?: string;
  };
  counts: Record<string, number>;
  workers: {
    count: number;
    workers: Record<string, string>[];
  };
};

export async function getQueueHealth(): Promise<QueueHealth> {
  const start = Date.now();

  try {
    const client = await jobQueue.client;
    await client.ping();
    const latencyMs = Date.now() - start;

    const [counts, workers] = await Promise.all([
      jobQueue.getJobCounts(
        "waiting",
        "active",
        "completed",
        "failed",
        "delayed",
        "paused",
      ),
      jobQueue.getWorkers(),
    ]);

    return {
      redis: { ok: true, latencyMs },
      counts,
      workers: { count: workers.length, workers },
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);

    return {
      redis: { ok: false, latencyMs: null, error: message },
      counts: {},
      workers: { count: 0, workers: [] },
    };
  }
}
