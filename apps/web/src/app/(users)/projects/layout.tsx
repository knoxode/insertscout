import NavBar from "@/ui/user/projects/sidenav";

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {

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
