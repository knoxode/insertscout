"use server";

import { createProjectCore } from "@insertscout/core/project/createProject";
import { getCurrentUserCore } from "@insertscout/core/users/getCurrent";
import { redirect } from "next/navigation";
import { headers } from "next/headers";

export async function createProjectAction(formData: FormData) {
  const [{ getAuth }] = await Promise.all([
    import("@/lib/authentication/auth"),
  ]);

  const auth = getAuth();

  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user) {
    redirect("/auth/login");
  }

  const user = await getCurrentUserCore(session.user.id);

  const result = await createProjectCore({
    inputName: String(formData.get("name") ?? "").trim(),
    inputDescription: String(formData.get("description") ?? "").trim(),
    userId: user.id
  });

  if (!result.success) {
    return { errors: result.errors };
  }

  redirect(`/projects/${result.id}`);
}
