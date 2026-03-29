import NavBar from "@/ui/nav-bar/sidenav";
import { redirect } from "next/navigation";
import { getAuthedUser } from "@/lib/authentication/get-authed-user";

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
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
