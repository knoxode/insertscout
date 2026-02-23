"use server";

import { updateProjectConfiguration } from "@/src/server/projects/configuration";
import { ProjectConfiguration } from "@/src/server/projects/types";
import { revalidatePath } from "next/cache";

export async function updateProjectConfigurationAction(
  projectId: string,
  config: ProjectConfiguration,
) {
  await updateProjectConfiguration(projectId, config);
  revalidatePath(`/projects/${projectId}`);
}
