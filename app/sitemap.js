import { TOOLS, CATEGORIES } from "@/lib/tools";
import { SITE_URL } from "@/lib/site";

// Fixed build-time date (Cache Components forbids new Date() in prerender).
const LASTMOD = "2026-12-10";

export default function sitemap() {
  const core = [
    { url: `${SITE_URL}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE_URL}/tools`, changeFrequency: "weekly", priority: 0.9 },
  ];

  const categories = CATEGORIES.map((c) => ({
    url: `${SITE_URL}/category/${c.id}`,
    changeFrequency: "weekly",
    priority: 0.7,
  }));

  const tools = TOOLS.filter((t) => t.live).map((t) => ({
    url: `${SITE_URL}/tools/${t.slug}`,
    changeFrequency: "monthly",
    priority: t.featured ? 0.9 : 0.6,
  }));

  return [...core, ...categories, ...tools].map((e) => ({
    ...e,
    lastModified: LASTMOD,
  }));
}
