"use server";

import { db } from "@/src/lib/db";
import { projects } from "@/src/db/schema";
import { getCurrentUser } from "@/src/server-actions/auth/getCurrentUser";
import { redirect } from "next/navigation";
import { validateCreateProject } from "@/src/server-actions/validation/newproject";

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
    })
    .returning();

  redirect(`/projects/${project.id}`);
}
