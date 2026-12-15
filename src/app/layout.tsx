import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import MilestoneWidget from "@/components/MilestoneWidget";
import { SiteStatsProvider } from "@/components/SiteStatsProvider";
import { ThemeProvider } from "@/components/ThemeProvider";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "CAT Helper — MBA Admission Intelligence",
    template: "%s · CAT Helper",
  },
  description:
    "Profile-first CAT percentile and composite-score predictions, B-school placement analytics, and GD/PI preparation for Indian MBA admissions.",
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
      </head>
      <body className="flex min-h-full flex-col">
        <ThemeProvider>
          <SiteStatsProvider>
            <Navbar />
            <div className="flex-1">{children}</div>
            <Footer />
            <MilestoneWidget />
          </SiteStatsProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
