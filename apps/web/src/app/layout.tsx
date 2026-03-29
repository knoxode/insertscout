import type { Metadata } from "next";
import { Roboto, Roboto_Mono } from "next/font/google";
import "./globals.css";

const robotoSans = Roboto({
  variable: "--font-roboto-sans",
  subsets: ["latin"],
});

const robotMono = Roboto_Mono({
  variable: "--font-roboto-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Insertscout",
  description: "A T-DNA insert location service.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${robotoSans.variable} ${robotMono.variable} antialiased`}
      >
        <div className="min-h-screen bg-[linear-gradient(135deg,#171717_0%,#1c1c28_38%,#2f2a63_50%,#161622_62%,#000000_100%)] text-neutral-100">
          {children}
        </div>
        <div className="fixed bottom-4 right-4 z-50 pointer-events-none">
          <div className="relative inline-block">
            {/* Shadow (bottom-right only) */}
            <div
              className="absolute inset-0 bg-black"
              style={{
                transform: "skewX(-8deg) translate(6px, 6px)",
              }}
            />

            {/* Banner */}
            <div
              className="relative bg-yellow-400 border-4 border-black px-8 py-3"
              style={{ transform: "skewX(-8deg)" }}
            >
              <span
                className="block text-black text-2xl font-extrabold uppercase tracking-wide"
                style={{ transform: "skewX(8deg)" }}
              >
                EARLY ACCESS
              </span>
            </div>
          </div>
        </div>
      </body>
    </html>
  );
}
