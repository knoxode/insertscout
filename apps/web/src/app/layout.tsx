import type { Metadata } from "next";

import { Roboto } from "next/font/google";
import "./globals.css";

const robotoSans = Roboto({
  variable: "--font-roboto-sans",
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
    <html lang="en" className={`dark ${robotoSans.variable}`}>
      <body className={`${robotoSans.className} antialiased`}>
        {children}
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
                className="block text-black text-2xl font-extrabold font-sans uppercase tracking-wide"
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
