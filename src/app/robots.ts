import type { MetadataRoute } from "next";

import { SITE_URL } from "@/lib/constants";

export const dynamic = "force-static";

export default function robots(): MetadataRoute.Robots {
  return {
    // Everything is crawlable (Google needs /_next/static JS/CSS to render the page).
    // Non-page responses are kept out of the index with X-Robots-Tag in firebase.json.
    rules: { userAgent: "*", allow: "/" },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
