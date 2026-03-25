import { findSingleProjectById } from "@insertscout/db/queries/primitives";
export async function getProjectStatus(projectId, userId) {
    const project = await findSingleProjectById(projectId);
    if (!project)
        throw new Error("Project not found");
    if (project.userId !== userId)
        throw new Error("Unauthorized");
    return {
        id: project.id,
        status: project.status,
    };
}
