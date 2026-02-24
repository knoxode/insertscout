"use server";

import { updateProjectConfiguration } from "@/server/projects/configuration";
import { ProjectConfiguration } from "@/server/projects/types";
import { revalidatePath } from "next/cache";

export async function updateProjectConfigurationAction(
  projectId: string,
  config: ProjectConfiguration,
) {
  await updateProjectConfiguration(projectId, config);
  revalidatePath(`/projects/${projectId}`);
}
