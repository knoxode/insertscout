"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { resetCombinedReference } from "@insertscout/db/operations/combinedReference";
import { retryJobDB } from "@insertscout/db/operations/jobs";
import { getFailedJobsForCombinedReference } from "@insertscout/db/queries/admin";
import { enqueueBioAnalysisPipeline } from "@insertscout/queue";
import { requireAdmin } from "./auth";

export async function retryRunAction(formData: FormData) {
  await requireAdmin();

  const jobId = String(formData.get("jobId") ?? "");
  const runId = String(formData.get("runId") ?? "");
  const combinedReferenceId = String(
    formData.get("combinedReferenceId") ?? "",
  );

  if (!jobId || !runId) {
    throw new Error("Missing job or run id");
  }

  // A FAILED combined reference is cached and will fail every retry until the
  // row is removed. Only reset it when the caller explicitly provided it.
  if (combinedReferenceId) {
    await resetCombinedReference(combinedReferenceId);
  }

  await retryJobDB(jobId);
  await enqueueBioAnalysisPipeline(jobId);

  revalidatePath("/admin/runs");
  revalidatePath(`/admin/runs/${runId}`);

  redirect(`/admin/runs/${runId}?retried=1`);
}

export async function retryReferenceRunsAction(formData: FormData) {
  await requireAdmin();

  const combinedReferenceId = String(
    formData.get("combinedReferenceId") ?? "",
  );
  const runId = String(formData.get("runId") ?? "");

  if (!combinedReferenceId || !runId) {
    throw new Error("Missing combined reference or run id");
  }

  const jobIds = await getFailedJobsForCombinedReference(combinedReferenceId);

  await resetCombinedReference(combinedReferenceId);

  for (const jobId of jobIds) {
    await retryJobDB(jobId);
    await enqueueBioAnalysisPipeline(jobId);
  }

  revalidatePath("/admin/runs");
  revalidatePath(`/admin/runs/${runId}`);

  redirect(`/admin/runs/${runId}?retried=${jobIds.length}`);
}
