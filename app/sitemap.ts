import type { MetadataRoute } from "next";
import { TREATMENTS_SEO, getSiteUrl } from "@/lib/treatmentsSeo";

const SITE_LAST_MODIFIED = "2026-12-29";

/**
 * Generates `/sitemap.xml` listing all public SEO routes (`/`, `/about`,
 * `/care`, and all four `/treatments/[slug]` pages) while explicitly excluding
 * private routes (`/admin` and `/review`).
 *
 * Uses a deterministic ISO `lastModified` date so the sitemap stays statically
 * prerendered under Next.js Cache Components (`cacheComponents: true`).
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const siteUrl = getSiteUrl();

  const treatmentEntries: MetadataRoute.Sitemap = TREATMENTS_SEO.map(
    (entry) => ({
      url: `${siteUrl}/treatments/${entry.slug}`,
      lastModified: SITE_LAST_MODIFIED,
      changeFrequency: "monthly",
      priority: 0.9,
    }),
  );

  return [
    {
      url: siteUrl,
      lastModified: SITE_LAST_MODIFIED,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${siteUrl}/about`,
      lastModified: SITE_LAST_MODIFIED,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${siteUrl}/care`,
      lastModified: SITE_LAST_MODIFIED,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    ...treatmentEntries,
  ];
}
