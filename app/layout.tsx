import type { Metadata, Viewport } from "next";
import { JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import Script from "next/script";
import { ClinicStoreProvider } from "@/components/ClinicStoreProvider";
import { ThemeProvider } from "@/components/ThemeProvider";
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
        {/* VoiceDesk AI public voice widget — external, one-line embed. */}
        <Script
          id="voicedesk"
          src={`${process.env.NEXT_PUBLIC_VOICEDESK_URL ?? "https://voicedesk-ai-production-15fd93fd.up.railway.app"}/widget.js`}
          strategy="afterInteractive"
          data-title="Talk to AI Receptionist"
          data-niche="dental_clinic"
          data-business="Aarogya Dental & Implant Studio"
          data-accent="#0d9488"
        />
        {/* Host-side offset so the widget's FAB stacks above this site's
            existing floating pill / mobile dock without overlapping. */}
        <Script
          id="voicedesk-offset"
          src="/voicedesk-offset.js"
          strategy="afterInteractive"
        />
        <ThemeProvider>
          <ClinicStoreProvider>{children}</ClinicStoreProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
