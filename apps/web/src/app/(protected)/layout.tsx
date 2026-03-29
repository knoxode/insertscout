import { redirect } from "next/navigation";
import NavBar from "@/ui/nav-bar/sidenav";

export default async function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [{ getAuthedUser }] = await Promise.all([
    import("@/lib/authentication/get-authed-user"),
  ]);

  const user = await getAuthedUser();

  if (!user) {
    redirect("/auth/login");
  }

  return (
    <div className="flex h-screen">
      <NavBar />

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
