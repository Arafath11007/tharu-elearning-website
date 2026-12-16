import type { MetadataRoute } from "next";
import { getCourses } from "@/lib/api/client";
import { siteUrl } from "@/lib/site";

const PAGES = ["", "/courses", "/about", "/contact", "/disclaimer", "/privacy", "/terms", "/refunds"];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const courses = await getCourses();
  return [...PAGES, ...courses.map(({ slug }) => `/courses/${slug}`)].map((path) => ({ url: `${siteUrl()}${path}` }));
}
