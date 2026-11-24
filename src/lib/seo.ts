import type { Metadata } from "next";

/**
 * One source for search and share metadata. Set NEXT_PUBLIC_SITE_URL when the
 * site moves to its own domain; canonicals, og:url and the sitemap follow it.
 */
function resolveSiteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL;
  if (explicit) return explicit.replace(/\/+$/, "");
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (vercel) return `https://${vercel}`;
  return "https://sanjog.vercel.app";
}

export const SITE_URL = resolveSiteUrl();
export const SITE_NAME = "Sanjog";
export const DEFAULT_TITLE = "Sanjog: practise sign language with live webcam feedback";
export const DEFAULT_DESCRIPTION =
  "Practise fingerspelling A–Z and 0–9 in front of your webcam. Sanjog recognises each sign as you make it and tracks your progress. Free, in your browser.";

export const KEYWORDS = [
  "sign language practice",
  "ASL fingerspelling",
  "learn ASL alphabet",
  "ASL numbers",
  "sign language app",
  "webcam sign language recognition",
  "hand tracking",
];

/** The share thumbnail (public/og/sanjog-og.png). Give a replacement a new filename so social caches refresh. */
export const OG_IMAGE = {
  url: "/og/sanjog-og.png",
  width: 1200,
  height: 630,
  alt: "Sanjog logo: a white S mark and the word sanjog on purple",
  type: "image/png",
} as const;

/** Complete per-page metadata. Pages must pass their own Open Graph block, since a child's openGraph replaces the parent's. */
export function pageMetadata({
  title,
  description = DEFAULT_DESCRIPTION,
  path,
  index = true,
}: {
  /** Page title; the root layout adds " · Sanjog". Omit on the homepage to use the default title. */
  title?: string;
  description?: string;
  /** Canonical path, e.g. "/about". */
  path: string;
  index?: boolean;
}): Metadata {
  const shareTitle = title ? `${title} · ${SITE_NAME}` : DEFAULT_TITLE;
  return {
    ...(title ? { title } : {}),
    description,
    alternates: { canonical: path },
    robots: index ? { index: true, follow: true } : { index: false, follow: false },
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      locale: "en_US",
      url: path,
      title: shareTitle,
      description,
      images: [OG_IMAGE],
    },
    twitter: {
      card: "summary_large_image",
      title: shareTitle,
      description,
      images: [{ url: OG_IMAGE.url, alt: OG_IMAGE.alt }],
    },
  };
}
