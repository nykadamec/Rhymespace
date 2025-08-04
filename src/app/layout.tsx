import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "RhymeSpace - AI-Powered Lyrics Studio",
  description: "Write song lyrics with AI assistance and rhyme highlighting. Modern lyrics editor with intelligent rhyme detection and suggestions.",
  keywords: ["RhymeSpace", "lyrics", "songwriting", "AI", "rhymes", "music", "poetry", "creative writing"],
  authors: [{ name: "Nykadamec" }],
  openGraph: {
    title: "RhymeSpace",
    description: "AI-powered lyrics studio with rhyme highlighting",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "RhymeSpace",
    description: "AI-powered lyrics studio with rhyme highlighting",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
      >
        {children}
        <Toaster />
      </body>
    </html>
  );
}
