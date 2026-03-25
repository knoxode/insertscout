"use server";

import { updateProjectConfiguration } from "@insertscout/db/operations/projects";
import type { ProjectConfiguration } from "@insertscout/db/queries/domain";
import { revalidatePath } from "next/cache";

export async function updateProjectConfigurationAction(
  projectId: string,
  config: ProjectConfiguration,
) {
  await updateProjectConfiguration(projectId, config);
  revalidatePath(`/projects/${projectId}`);
}
