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
        <div className="min-h-screen bg-gradient-to-br from-neutral-900 via-indigo-950/20 to-black text-neutral-100">
          {children}
        </div>
      </body>
    </html>
  );
}
