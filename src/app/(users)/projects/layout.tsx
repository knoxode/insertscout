import NavBar from "@/src/ui/user/projects/sidenav";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="flex h-screen" >
      <NavBar />
      <div className="
          flex flex-1 flex-col
          bg-gradient-to-br from-neutral-900 via-indigo-950/20 to-black
        ">
        {children}
      </div>
    </div>

  );
}

