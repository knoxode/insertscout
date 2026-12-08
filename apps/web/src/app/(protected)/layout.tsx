import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { ConstellationBackground } from "@/components/ui/constellation";
import Aurora from "@/components/Aurora";
import NavBar from "@/ui/nav-bar/sidenav";
import { isAdmin, isDeveloper } from "@/lib/authentication/roles";

export default async function RootLayout({
  children,
  modal,
}: {
  children: React.ReactNode;
  modal: React.ReactNode;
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

  const user = await getCurrentUserCore(session.user.id);
  if (!user) throw new Error("Unauthorized");

  return (
    <div className="relative min-h-screen overflow-hidden bg-background text-foreground">
      <div className="fixed inset-0 z-0">
        {/* Constellation (bottom layer) */}
        <ConstellationBackground
          nodeColor="rgba(217, 119, 6, 0.9)"
          lineColor="rgba(136, 196, 255, 0.25)"
        />

        {/* Aurora (top layer, fades downward) */}
        <div className="absolute inset-0">
          <Aurora
            colorStops={["#5227FF", "#EA8A30", "#5227FF"]}
            amplitude={0.8}
            blend={0.95}
          />

          {/* Gradient mask so aurora is stronger at top */}
          <div className="pointer-events-none absolute inset-0 bg-linear-to-b from-black/40 via-transparent to-transparent" />
        </div>
      </div>

      <div className="relative z-10 flex h-dvh flex-col md:flex-row">
        <NavBar
          userType={isAdmin(user) ? "admin" : "user"}
          canReviewOnboarding={isDeveloper(user)}
          user={{
            name: user.name,
            email: user.email,
            image: user.image,
          }}
        />

        <main
          className="
            flex min-h-0 min-w-0 flex-1 flex-col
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

      {/* Intercepted routes (for example /account-settings as an overlay). */}
      {modal}
    </div>
  );
}
