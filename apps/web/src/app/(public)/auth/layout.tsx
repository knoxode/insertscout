import Aurora from "@/components/Aurora";
import { ConstellationBackground } from "@/components/ui/constellation";

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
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

      {/* Optional overlay for readability */}
      <div className="fixed inset-0 -z-10 bg-black/40" />

      {/* Content */}
      <section className="relative flex min-h-screen items-center justify-center overflow-y-auto p-4 font-sans text-white">
        {children}
      </section>
    </>
  );
}
