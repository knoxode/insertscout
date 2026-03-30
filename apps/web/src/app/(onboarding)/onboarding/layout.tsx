import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { ConstellationBackground } from "@/components/ui/constellation";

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
      <div className="pointer-events-none absolute inset-0 z-0">
        <ConstellationBackground
          nodeColor="rgba(217, 119, 6, 1)"
          lineColor="rgba(136, 196, 255, 0.40)"
        />
      </div>

      {/* Centered content */}
      <div className="relative z-10 flex min-h-screen items-center justify-center px-6 py-10">
        {children}
      </div>
    </div>
  );
}
