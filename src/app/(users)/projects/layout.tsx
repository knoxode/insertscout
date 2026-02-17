import NavBar from "@/app/ui/user/projects/sidenav";

function Header() {
  return (
    <div className="h-10 border-t px-4 flex items-center">
      Header
    </div>
  )
}

function Footer() {
  return (
    <div className="h-10 border-t px-4 flex items-center">
      Footer
    </div>
  )
}
export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="flex h-screen bg-surface-10" >
      <NavBar />
      <div className="flex flex-1 flex-col">
        <Header />
        {children}
        <Footer />
      </div>
    </div>

  );
}

