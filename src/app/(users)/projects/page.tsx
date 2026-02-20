import { auth } from "@/src/lib/authentication/auth";
import OverviewLayout from "@/src/ui/user/projects/overview";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

export default async function ProjectsPage() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    redirect("/auth/login");
  }

  return (
    <section className="flex flex-col overflow-y-auto p-4 text-white">
      <div className="border-b border-neutral-600 p-4 text-6xl">
        Welcome {session.user.name}
      </div>

      <OverviewLayout userId={session.user.id} />
    </section>
  )
}
