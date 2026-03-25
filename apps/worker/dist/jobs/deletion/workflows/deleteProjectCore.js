import { cascadeDelete } from "../cascade/executor";
import { withProjectLock } from "../locks/projectLock";
export async function deleteProject(projectId) {
    return withProjectLock(projectId, async () => {
        return cascadeDelete("project", projectId);
    });
}
