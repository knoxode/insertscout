import NavBar from "@/ui/user/projects/sidenav";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {

  const [{ getAuth }] = await Promise.all([
    import("@/lib/authentication/auth")
  ]);

  const auth = getAuth();

  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user) {
    redirect("/auth/login");
  }

  return (
    <div className="flex h-screen">
      <NavBar />

      <main
        className="
          relative
          flex flex-1 flex-col
          bg-gradient-to-br from-neutral-900 via-indigo-950/20 to-black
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

