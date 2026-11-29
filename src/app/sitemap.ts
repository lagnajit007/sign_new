import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";
import { publicProfileUsernames } from "@/lib/public-profile";

// Rebuilt at most hourly, so new public profiles show up without a deploy.
export const revalidate = 3600;

/** Public pages only: marketing pages plus learners who set their profile to public. The dashboard and API are private. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages: { path: string; priority: number; changeFrequency: "weekly" | "monthly" | "yearly" }[] = [
    { path: "/", priority: 1, changeFrequency: "weekly" },
    { path: "/about", priority: 0.7, changeFrequency: "monthly" },
    { path: "/contact", priority: 0.5, changeFrequency: "yearly" },
    { path: "/sign-up", priority: 0.6, changeFrequency: "yearly" },
    { path: "/privacy", priority: 0.3, changeFrequency: "yearly" },
    { path: "/terms", priority: 0.3, changeFrequency: "yearly" },
    { path: "/cookies", priority: 0.3, changeFrequency: "yearly" },
  ];
  const lastModified = new Date();
  const fixed = pages.map(({ path, priority, changeFrequency }) => ({
    url: path === "/" ? SITE_URL : `${SITE_URL}${path}`,
    lastModified,
    changeFrequency,
    priority,
  }));

  let profiles: MetadataRoute.Sitemap = [];
  try {
    profiles = (await publicProfileUsernames()).map((u) => ({ url: `${SITE_URL}/u/${u}`, changeFrequency: "weekly" as const, priority: 0.4 }));
  } catch (err) {
    console.error("[sitemap] public profiles unavailable", err);
  }
  return [...fixed, ...profiles];
}
