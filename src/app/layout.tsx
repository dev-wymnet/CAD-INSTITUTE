import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { site } from "@/content/site";
import { SiteNavbar } from "@/components/layout/site-navbar";
import { PublicOnly } from "@/components/layout/site-chrome";
import { Footer } from "@/components/layout/footer";
import { WhatsAppFab } from "@/components/layout/whatsapp-fab";
import { SiteAnnouncement } from "@/components/layout/site-announcement";
import { RevealObserver } from "@/components/motion/reveal-observer";
import { Analytics } from "@/components/seo/analytics";
import { OrganizationJsonLd } from "@/components/seo/json-ld";

const inter = Inter({
  subsets: ["latin"],
  axes: ["opsz"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: `${site.name} | ${site.tagline}`,
    template: `%s | ${site.shortName}`,
  },
  description: site.description,
  openGraph: { type: "website", siteName: site.name, locale: "en_NG" },
  twitter: { card: "summary_large_image" },
  // Search Console: set NEXT_PUBLIC_GSC_VERIFICATION to the HTML-tag token
  ...(process.env.NEXT_PUBLIC_GSC_VERIFICATION && { verification: { google: process.env.NEXT_PUBLIC_GSC_VERIFICATION } }),
};

export const viewport: Viewport = {
  themeColor: "#080c0e",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-NG" className={inter.variable} suppressHydrationWarning>
      <head>
        {/* Lets CSS hide reveal-on-scroll elements only when JS is available */}
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js')" }} />
      </head>
      <body>
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        <PublicOnly>
          <SiteNavbar />
        </PublicOnly>
        <main id="main">{children}</main>
        <PublicOnly>
          <Footer />
          <WhatsAppFab />
          <SiteAnnouncement />
        </PublicOnly>
        <RevealObserver />
        <OrganizationJsonLd />
        <Analytics />
      </body>
    </html>
  );
}
