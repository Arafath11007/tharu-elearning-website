import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { getProfile } from "@/lib/api/client";
import preview from "@/link-preview/link-preview.png";
import { siteUrl } from "@/lib/site";
import { InstrumentSans, display, heading } from "./fonts";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const { site, short_bio, headline } = await getProfile();
  return {
    metadataBase: new URL(siteUrl()),
    title: { default: `${site.site_name}: ${site.tagline.toLowerCase()}`, template: `%s | ${site.site_name}` },
    description: short_bio,
    openGraph: { type: "website", locale: "en_IN", siteName: site.site_name, images: [{ url: preview.src, width: preview.width, height: preview.height, alt: headline }] },
    twitter: { card: "summary_large_image" },
  };
}

export const viewport: Viewport = { themeColor: "#f3f6f9" };

export default async function RootLayout({ children }: { children: ReactNode }) {
  const { site } = await getProfile();
  return (
    <html lang="en-IN" className={`${display.variable} ${heading.variable} ${InstrumentSans.variable}`}>
      <body>
        <a
          href="#content"
          className="button absolute top-2 left-4 z-10 -translate-y-20 focus:translate-y-0"
        >
          Skip to content
        </a>
        <SiteHeader name={site.site_name} />
        <main id="content" tabIndex={-1} className="outline-none">{children}</main>
        <SiteFooter site={site} />
      </body>
    </html>
  );
}
