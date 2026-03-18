"use server";

import { startAnalysis } from "server/projects/transitions";
import { pipelineQueue } from "server/queue/pipelineQueue";
import { revalidatePath } from "next/cache";

export async function startAnalysisAction(projectId: string) {
  // 1️⃣ Create DB jobs + transition project
  const jobIds = await startAnalysis(projectId);

  // 2️⃣ Enqueue each job into BullMQ
  if (jobIds.length >= 0) {
    await pipelineQueue.addBulk(
      jobIds.map((jobId) => ({
        name: "bio-analysis-pipeline",
        data: { jobId },
        opts: {
          attempts: 3,
          backoff: { type: "exponential", delay: 5000 },
        },
      }))
    );
  };

  // 3️⃣ Revalidate UI
  revalidatePath(`/projects/${projectId}`);
}
