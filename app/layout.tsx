import type { Metadata } from "next";
import { Space_Grotesk, Inter, JetBrains_Mono } from "next/font/google";
import "@/styles/globals.css";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
  weight: ["400", "500", "600", "700"],
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-body",
  display: "swap",
  weight: ["400", "500", "600"],
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
  weight: ["400", "500"],
});

export const metadata: Metadata = {
  title: "Parallax — AI Investment Research Agent",
  description:
    "The research that takes a portfolio analyst 6 hours — in 60 seconds, with sources you can audit. Every angle. One verdict.",
  keywords: [
    "AI",
    "investment research",
    "equity analysis",
    "stock research",
    "financial analysis",
  ],
  openGraph: {
    title: "Parallax — Every Angle. One Verdict.",
    description:
      "AI-powered equity research that mimics a real analyst workflow. 6 parallel research nodes, confidence-weighted scorecard, and adversarial bear case — all in under 90 seconds.",
    type: "website",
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
      className={`${spaceGrotesk.variable} ${inter.variable} ${jetbrainsMono.variable}`}
    >
      <body>
        <Navbar />
        <div className="pt-16">
          {children}
        </div>
        <Footer />
      </body>
    </html>
  );
}
