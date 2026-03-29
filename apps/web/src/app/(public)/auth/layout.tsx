import Aurora from "@/components/Aurora";

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      {/* Background */}
      <div className="fixed inset-0 -z-10">
        <Aurora
          colorStops={["#5227FF", "#EA8A30", "#5227FF"]}
          amplitude={0.8}
          blend={0.95}
        />
      </div>

      {/* Optional overlay for readability */}
      <div className="fixed inset-0 -z-10 bg-black/40" />

      {/* Content */}
      <section className="relative flex min-h-screen items-center justify-center overflow-y-auto p-4 font-sans text-white">
        {children}
      </section>
    </>
  );
}
