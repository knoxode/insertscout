import { db } from "../../db";
import { projects } from "../../schema";

export async function createProjectDB(userId: string, name: string, description: string | null, retentionExpiresAt: Date) {

  const result = await db
    .insert(projects)
    .values({
      name,
      description: description,
      userId,
      retentionExpiresAt
    })
    .returning({ id: projects.id });

  if (!result[0]) {
    throw new Error("Failed to create project");
  }

  return result[0].id;

}
