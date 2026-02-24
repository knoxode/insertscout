import type { InferSelectModel } from "drizzle-orm";
import { user as userTable } from "@/db/schema";
import { auth } from "@/lib/authentication/auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

type DbUser = InferSelectModel<typeof userTable>;

export async function getCurrentUser(): Promise<DbUser> {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user) {
    redirect("/auth/login");
  }

  const u = session.user;

  return {
    ...u,
    image: u.image ?? null,
  } as DbUser;
}
