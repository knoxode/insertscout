"use server";

import { startAnalysis } from "@/server/projects/transitions";
import { revalidatePath } from "next/cache";

export async function startAnalysisAction(projectId: string) {
  await startAnalysis(projectId);
  revalidatePath(`/projects/${projectId}`);
}
