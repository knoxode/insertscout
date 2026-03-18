"use server";

import { db } from "@/lib/db";
import { projects } from "@/db/schema";
import { getCurrentUser } from "@/server-actions/auth/getCurrentUser";
import { redirect } from "next/navigation";
import { validateCreateProject, } from "server/projects/validation";
import { computeRetentionExpiry } from "server/projects/retention";

export async function createProjectAction(formData: FormData) {
  const user = await getCurrentUser();

  const input = {
    name: (formData.get("name") as string) ?? "",
    description:
      ((formData.get("description") as string) ?? "").trim() || null,
  };

  const errors = validateCreateProject(input);

  if (errors) {
    return { errors };
  }

  const [project] = await db
    .insert(projects)
    .values({
      name: input.name.trim(),
      description: input.description,
      userId: user.id,
      retentionExpiresAt: computeRetentionExpiry()
    })
    .returning();

  redirect(`/projects/${project.id}`);
}
