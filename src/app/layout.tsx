import type { Metadata, Viewport } from "next";
import { SerwistProvider } from "@serwist/turbopack/react";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const APP_NAME = "Web Template";

export const metadata: Metadata = {
  applicationName: APP_NAME,
  title: APP_NAME,
  description: "A Next.js PWA template.",
  // iOS ignores most of the web manifest: these tags make "Add to Home Screen"
  // open the app full-screen with its own name. The icon comes from apple-icon.png.
  appleWebApp: {
    capable: true,
    title: APP_NAME,
    statusBarStyle: "default",
  },
};

export const viewport: Viewport = {
  themeColor: "#18181b",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        {/* Registers the service worker. Off in dev, where a caching worker would
            serve stale pages and hide your edits. Test it with `pnpm build && pnpm start`.
            cacheOnNavigation is off: the worker caches no pages (see docs/adr/0001). */}
        <SerwistProvider
          swUrl="/serwist/sw.js"
          disable={process.env.NODE_ENV === "development"}
          cacheOnNavigation={false}
        >
          {children}
        </SerwistProvider>
      </body>
    </html>
  );
}
