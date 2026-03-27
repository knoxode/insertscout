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
      <body className={`${robotoSans.variable} ${robotMono.variable} antialiased`}>
        <div className="min-h-screen bg-[linear-gradient(135deg,#171717_0%,#1c1c28_38%,#2f2a63_50%,#161622_62%,#000000_100%)] text-neutral-100">
          {children}
        </div>
      </body>
    </html>
  );
}
