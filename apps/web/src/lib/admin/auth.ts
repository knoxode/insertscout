import { redirect } from "next/navigation";
import { getAuthedUser } from "@/lib/authentication/get-authed-user";
import { isAdmin } from "./roles";

export async function requireAdmin() {
  const user = await getAuthedUser();

  if (!user) {
    redirect("/auth/login");
  }

  if (!isAdmin(user)) {
    redirect("/overview");
  }

  return user;
}
