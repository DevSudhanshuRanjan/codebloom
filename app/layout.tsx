import type { Metadata, Viewport } from "next";
import { site } from "@/lib/site";
import "@fontsource-variable/geist";
import "@fontsource-variable/jetbrains-mono";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: site,
  applicationName: "Codebloom",
  verification: {
    google: process.env.GOOGLE_SITE_VERIFICATION || "FXyOWYhDgdmButgU8RmXEAxCf6wR15gLhDJm7wav314",
  },
};

export const viewport: Viewport = { themeColor: "#101113" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      {/* Some browser extensions attach shortcut attributes to the body before hydration. */}
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
