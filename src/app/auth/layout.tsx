function Header() {
  return (
    <div id="header" className="h-10 border-t px-4 flex items-center">
      Header
    </div>
  )
}

function Footer() {
  return (
    <div id="footer" className="h-10 border-t px-4 flex items-center">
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
    <div className="flex flex-col h-screen bg-gradient-to-br from-neutral-900 via-indigo-950/20 to-black">
      <Header />
      <section className="flex flex-1 items-center justify-center overflow-y-auto p-4 text-white">
        {children}
      </section>
      <Footer />
    </div>

  );
}


