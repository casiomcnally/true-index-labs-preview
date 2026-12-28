import type { Metadata, Viewport } from "next";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { PwaRegister } from "@/components/PwaRegister";
import { CommandDock } from "@/components/CommandShell";
import "./globals.css";
import "./night.css";
import "./command.css";
import "./scroll-stability.css";
import "./compact-disclaimer.css";

export const metadata: Metadata = {
  title: "True Index Labs — Mission-Critical Positioning & Applied Software",
  description:
    "True Index Labs builds offline-capable emergency positioning systems, distinctive websites, installable apps, and interactive data models.",
  applicationName: "True Index Labs",
  robots: { index: false, follow: false },
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/icons/favicon-32.png", sizes: "32x32", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "True Index",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#F4F5F7",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="day">
      <body>
        <a className="skip" href="#main">
          Skip to content
        </a>
        <PwaRegister />
        <SiteHeader />
        <main id="main">{children}</main>
        <SiteFooter />
        <CommandDock />
      </body>
    </html>
  );
}
