import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/treatmentsSeo";

/**
 * Generates `/robots.txt` allowing indexing of public clinic pages while
 * disallowing internal/unlisted routes (`/admin` and `/review`) and pointing
 * crawlers to `/sitemap.xml`.
 */
export default function robots(): MetadataRoute.Robots {
  const siteUrl = getSiteUrl();

  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/review"],
    },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
