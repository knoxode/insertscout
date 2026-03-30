import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { ConstellationBackground } from "@/components/ui/constellation";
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
  console.log("=== SESSION LOOKUP ===");
  console.log("Result:", session);
  const user = await getCurrentUserCore(session.user.id);
  if (!user) throw new Error("Unauthorized");

  return (
    <div className="relative min-h-screen overflow-hidden bg-background text-foreground">
      <div className="pointer-events-none absolute inset-0 z-0">
        <ConstellationBackground
          nodeColor="rgba(217, 119, 6, 1)"
          lineColor="rgba(136, 196, 255, 0.40)"
        />
      </div>

      <div className="relative z-10 flex h-screen">
        <NavBar userType="admin" />

        <main
          className="
            flex flex-1 flex-col
            overflow-y-auto
            overscroll-none
            bg-transparent
            p-4
            pb-28
          "
        >
          {children}
        </main>
      </div>
    </div>
  );
}
