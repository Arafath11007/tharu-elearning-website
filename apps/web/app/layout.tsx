import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { AnnouncementBar } from "@/components/announcement-bar";
import { Arrivals } from "@/components/arrivals";
import { Loader } from "@/components/loader";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { getCourses, getProfile } from "@/lib/api/client";
import preview from "@/link-preview/link-preview.png";
import { LOADER_SCRIPT, bootScript } from "@/lib/boot";
import { HOME_HEADLINE, siteUrl } from "@/lib/site";
import { body, display } from "./fonts";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const { site, short_bio } = await getProfile();
  return {
    metadataBase: new URL(siteUrl()),
    title: { default: `${site.site_name}: ${site.tagline.toLowerCase()}`, template: `%s | ${site.site_name}` },
    description: short_bio,
    openGraph: { type: "website", locale: "en_IN", siteName: site.site_name, images: [{ url: preview.src, width: preview.width, height: preview.height, alt: `${HOME_HEADLINE.india} ${HOME_HEADLINE.us}` }] },
    twitter: { card: "summary_large_image" },
  };
}

// The browser's own bar cannot read CSS, so this repeats --color-turmeric.
export const viewport: Viewport = { themeColor: "#f7b718" };

export default async function RootLayout({ children }: { children: ReactNode }) {
  const [profile, courses] = await Promise.all([getProfile(), getCourses()]);
  const { announcement, site } = profile;
  return (
    // The boot script adds attributes to <html> before React starts.
    <html lang="en-IN" className={`${display.variable} ${body.variable}`} data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: bootScript(announcement?.text) }} />
      </head>
      <body>
        <Loader />
        <a href="#content" className="button absolute top-2 left-4 z-30 -translate-y-24 focus:translate-y-0">Skip to content</a>
        {announcement ? <AnnouncementBar announcement={announcement} /> : null}
        <SiteHeader name={site.site_name} />
        <main id="content" tabIndex={-1} className="outline-none">{children}</main>
        <script dangerouslySetInnerHTML={{ __html: LOADER_SCRIPT }} />
        <SiteFooter profile={profile} courses={courses} />
        <Arrivals />
      </body>
    </html>
  );
}
