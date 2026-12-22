import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "next-themes";
import { Suspense } from "react";
import ParticlesBackground from "@/components/particles-background";
import CursorSpotlight from "@/components/ui/cursor-spotlight";
import { SITE_URL } from "@/lib/seo";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Zaid Alradaideh — Portfolio",
    template: "%s | Zaid Alradaideh",
  },
  description:
    "Portfolio of Zaid Alradaideh — projects, technical skills, experience, education, and contact information.",
  openGraph: {
    type: "website",
    locale: "en_US",
    url: SITE_URL,
    siteName: "Zaid Alradaideh",
    title: "Zaid Alradaideh — Portfolio",
    description:
      "Portfolio of Zaid Alradaideh — projects, technical skills, experience, education, and contact information.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Zaid Alradaideh — Portfolio",
    description:
      "Portfolio of Zaid Alradaideh — projects, technical skills, experience, education, and contact information.",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col">
        <ThemeProvider attribute="class" defaultTheme="dark">
          <Suspense fallback={null}>
            <CursorSpotlight />
          </Suspense>
          <ParticlesBackground />
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
