import type { Metadata, Viewport } from "next";
import { JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import Script from "next/script";
import { Suspense } from "react";
import { ClinicStoreProvider } from "@/components/ClinicStoreProvider";
import { ThemeProvider } from "@/components/ThemeProvider";
import { VoiceDeskWidget } from "@/components/VoiceDeskWidget";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-plus-jakarta",
});

const jetBrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-jetbrains-mono",
});

export const metadata: Metadata = {
  title: "Aarogya Dental & Implant Studio | Dharampeth, Nagpur",
  description:
    "Precision dental implants, smile design, and transparent clinical care at Aarogya Dental & Implant Studio in Dharampeth, Nagpur.",
};

/**
 * Advertise both supported color schemes to the browser so auto-dark /
 * force-dark engines (Samsung Internet on Android) can stop inverting
 * our hand-tuned dark UI, bright cyan accents, and white SVG artwork.
 */
export const viewport: Viewport = {
  colorScheme: "dark light",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-theme="dark"
      suppressHydrationWarning
      className={`${plusJakartaSans.variable} ${jetBrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col font-sans">
        <Script
          id="theme-init"
          src="/theme-init.js"
          strategy="beforeInteractive"
        />
        <Suspense fallback={null}>
          <VoiceDeskWidget />
        </Suspense>
        <ThemeProvider>
          <ClinicStoreProvider>{children}</ClinicStoreProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
