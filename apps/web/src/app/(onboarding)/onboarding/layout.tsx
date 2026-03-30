import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { ConstellationBackground } from "@/components/ui/constellation";
import Aurora from "@/components/Aurora";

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

  const user = await getCurrentUserCore(session.user.id);
  if (!user) throw new Error("Unauthorized");

  return (
    <div className="relative isolate min-h-screen overflow-hidden bg-background text-foreground">
      {/* Background */}
      <div className="fixed inset-0 -z-10">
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

      {/* Centered content */}
      <div className="relative z-10 flex min-h-screen items-center justify-center px-6 py-10">
        {children}
      </div>
    </div>
  );
}
