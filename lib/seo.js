import { getTool } from "@/lib/tools";

// Build unique, keyword-right metadata for a tool page from the registry.
// Title flows through the root title template → "<Name> — Mediabytez".
export function toolMeta(slug) {
  const t = getTool(slug);
  if (!t) return {};
  const url = `/tools/${slug}`;
  const fullTitle = `${t.name} — Mediabytez`;
  const description =
    `${t.blurb} 100% free and private — runs entirely in your browser, no sign-up and no upload.`;
  return {
    title: t.name,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      url,
      title: fullTitle,
      description,
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
    },
  };
}
