import { cascadeDelete } from "../cascade/executor";

export async function deleteProject(projectId: string) {
  return cascadeDelete("project", projectId);
}
