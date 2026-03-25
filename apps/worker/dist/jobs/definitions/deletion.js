import { withProjectLock } from "../deletion/locks/projectLock";
import { deleteProject } from "../deletion/workflows/deleteProjectCore";
import { deleteSample } from "../deletion/workflows/deleteSampleCore";
export const deleteProjectHandler = async ({ payload }) => {
    return withProjectLock(payload.projectId, async () => {
        return deleteProject(payload.projectId);
    });
};
export const deleteSampleHandler = async ({ payload }) => {
    return withProjectLock(payload.sampleId, async () => {
        return deleteSample(payload.sampleId);
    });
};
