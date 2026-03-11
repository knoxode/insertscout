
import { db } from "@/lib/db";
import { projects } from "@/db/schema";
import { and, eq } from "drizzle-orm";
import { getCurrentUser } from "@/server-actions/auth/getCurrentUser";
import { redirect } from "next/navigation";

export async function getProjectStatus(projectId: string, userId: string) {
  const project = await db.query.projects.findFirst({
    where: eq(projects.id, projectId),
  });

  if (!project) throw new Error("Project not found");
  if (project.userId !== userId) throw new Error("Unauthorized");

  return {
    id: project.id,
    status: project.status,
  };
}

export default async function currentProjectInfo(projectId: string) {
  const user = await getCurrentUser();

  const result = await db
    .select()
    .from(projects)
    .where(
      and(
        eq(projects.id, projectId),
        eq(projects.userId, user.id)
      )
    )
    .limit(1);

  if (!result[0]) {
    redirect("/projects");
  }

  return result[0] ?? null;
}
