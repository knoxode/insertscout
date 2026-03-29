import { headers } from "next/headers";
import { redirect } from "next/navigation";
import NavBar from "@/ui/nav-bar/sidenav";

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [{ getAuth }, { getCurrentUserCore }] = await Promise.all([
    import("@/lib/authentication/auth"),
    import("@insertscout/core/users/getCurrent"),
  ]);

  const auth = getAuth();

  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user) {
    redirect("/auth/login");
  }

  if (session.user.role !== "admin") {
    redirect("/overview");
  }

  const user = await getCurrentUserCore(session.user.id);
  if (!user) throw new Error("Unauthorized");

  return (
    <div className="flex h-screen">
      <NavBar userType="admin" />

      <main
        className="
          relative
          flex flex-1 flex-col
          bg-[linear-gradient(135deg,#171717_0%,#1c1c28_38%,#2f2a63_50%,#161622_62%,#000000_100%)]
          p-4
          pb-28
          overflow-y-auto
          overscroll-none
        "
      >
        {children}
      </main>
    </div>
  );
}
