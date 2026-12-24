import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Bebas_Neue } from "next/font/google";
import { RoleNav } from "@/components/RoleNav";
import { Toaster } from "@/components/Toaster";
import { AppShell } from "@/components/AppShell";
import { NetworkBanner } from "@/components/NetworkBanner";
import { TestModeBanner } from "@/components/TestModeBanner";
import { TURNSTILE_ORIGIN, turnstileCspEnabled } from "@/lib/captcha";

const bebas = Bebas_Neue({ weight: "400", subsets: ["latin", "latin-ext"], variable: "--font-bebas", display: "swap" });

export const metadata: Metadata = {
  title: "Food Porter · Tilburg",
  description: "Sneller je avondeten bezorgd in Tilburg, door lokale riders die zelf hun tempo kiezen.",
  icons: { icon: [{ url: `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/icons/icon-192.png`, sizes: "192x192", type: "image/png" }], apple: `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/icons/apple-touch-icon.png` },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#ffffff" };

const SUPA = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").replace(/\/$/, "");
// Turnstile needs its script, iframe and challenge API. Other directives stay unchanged.
const TURNSTILE = turnstileCspEnabled() ? ` ${TURNSTILE_ORIGIN}` : "";
const CSP = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${TURNSTILE}`, // Next.js static export uses inline bootstrap scripts
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob: https://tile.openstreetmap.org ${SUPA}`, // SUPA: signed URLs for support photos
  `connect-src 'self' ${SUPA} ${SUPA.replace(/^https/, "wss")} https://api.pdok.nl${TURNSTILE}`,
  "font-src 'self' data:",
  "worker-src 'self'", "manifest-src 'self'",
  "object-src 'none'", "base-uri 'self'", "form-action 'self'",
  TURNSTILE ? `frame-src${TURNSTILE}` : "frame-src 'none'",
].join("; ");

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="nl" className={bebas.variable}>
      <head>
        {/* GitHub Pages cannot send HTTP headers, so the policy is set via meta (frame-ancestors/HSTS are not possible this way). */}
        <meta httpEquiv="Content-Security-Policy" content={CSP} />
        <meta name="referrer" content="strict-origin-when-cross-origin" />
      </head>
      <body className="font-sans antialiased">
        <AppShell>
          <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-[60] focus:rounded-lg focus:bg-white focus:px-3 focus:py-2 focus:font-bold">Naar inhoud / Skip to content</a>
          <TestModeBanner />
          <NetworkBanner />
          {children}
          <RoleNav />
          <Toaster />
        </AppShell>
      </body>
    </html>
  );
}
