
import { db } from "@/lib/db";
import { projects } from "@/db/schema";
import { and, eq } from "drizzle-orm";
import { getCurrentUser } from "@/server-actions/auth/getCurrentUser";
import { redirect } from "next/navigation";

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
