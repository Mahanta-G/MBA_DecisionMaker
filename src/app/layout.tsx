import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import MilestoneWidget from "@/components/MilestoneWidget";
import CursorTrail from "@/components/CursorTrail";
import RouteTransition from "@/components/RouteTransition";
import { SiteStatsProvider } from "@/components/SiteStatsProvider";
import { ThemeProvider } from "@/components/ThemeProvider";
import {
  FAQ_JSON_LD,
  SITE_URL,
  WEB_APPLICATION_JSON_LD,
  serializeJsonLd,
} from "@/utils/seo";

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
    default: "CAT Helper: Free CAT call calculator & B-school guide",
    template: "%s · CAT Helper",
  },
  description:
    "A free, private place to check your chances of a B-school call, compare colleges, understand cutoffs, and plan your CAT and GD/PI preparation, built by an aspirant, for aspirants.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
  themeColor: "#f4f0e7",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{if(localStorage.getItem('cat_helper_theme')==='dark'){document.documentElement.classList.add('dark');document.documentElement.style.colorScheme='dark';}}catch(e){}",
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: serializeJsonLd(WEB_APPLICATION_JSON_LD),
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: serializeJsonLd(FAQ_JSON_LD),
          }}
        />
      </head>
      <body className="flex min-h-full flex-col">
        <ThemeProvider>
          <SiteStatsProvider>
            <a href="#main-content" className="skip-link">
              Skip to main content
            </a>
            <Navbar />
            <RouteTransition>{children}</RouteTransition>
            <Footer />
            <MilestoneWidget />
            <CursorTrail />
          </SiteStatsProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
