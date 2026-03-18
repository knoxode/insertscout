import { cascadeDelete } from "../cascade/executor";
import { withProjectLock } from "../primitives/projectLock";

export async function deleteProjectCore(projectId: string) {
  return withProjectLock(projectId, async () => {
    const result = await cascadeDelete("project", projectId);

    return {
      deletedProjects: result.deletedProjects,
      deletedJobs: result.deletedJobs,
      deletedJobRuns: result.deletedJobRuns,
      deletedArtifacts: result.deletedArtifacts,
    };
  });
}
