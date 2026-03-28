import { projects } from "../../schema";
import { safeDBDelete } from "./_internal/safeDBDelete";
import { db } from "../../db";
import { eq, and, isNull } from "drizzle-orm";

export async function softDeleteProject(projectId: string): Promise<boolean> {
  const result = await safeDBDelete(projects, projects.id, projects.deletedAt, projectId);

  if (!result) {
    return false;
  };
  return true;
}

export async function requestProjectDeletionInDb(projectId: string): Promise<boolean> {
  const now = new Date();

  const [project] = await db
    .update(projects)
    .set({
      deletionRequestedAt: now,
    })
    .where(
      and(
        eq(projects.id, projectId),
        isNull(projects.deletedAt),
        isNull(projects.deletionRequestedAt),
      )
    )
    .returning({ id: projects.id });

  return !!project;
}
