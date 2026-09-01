import type { Metadata } from "next";
import { Barlow, Rajdhani } from "next/font/google";
import "./globals.css";
import { FeedbackProvider } from "@/components/feedback/FeedbackProvider";

const barlow = Barlow({
  variable: "--font-barlow",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});
const rajdhani = Rajdhani({
  variable: "--font-rajdhani",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

export const metadata: Metadata = {
  title: "ATM Join",
  description: "One recruitment portal for the Army, Navy and Air Force.",
};

// Runs before first paint so the saved theme never flashes. Default is "system".
const THEME_SCRIPT = `try{var t=localStorage.getItem("theme");document.documentElement.dataset.theme=t==="light"||t==="dark"?t:"system"}catch(e){document.documentElement.dataset.theme="system"}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // The script sets data-theme on <html> before React hydrates, hence the suppressed warning.
    <html
      lang="en"
      data-theme="system"
      suppressHydrationWarning
      className={`${barlow.variable} ${rajdhani.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="min-h-full flex flex-col">
        <FeedbackProvider>{children}</FeedbackProvider>
      </body>
    </html>
  );
}
