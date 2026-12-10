import Link from "next/link";
import { notFound } from "next/navigation";
import { CATEGORIES, categoryMeta, toolsByCategory } from "@/lib/tools";
import ToolCard from "@/components/ui/ToolCard";
import Icon from "@/components/ui/Icon";
import Reveal from "@/components/ui/Reveal";

export function generateStaticParams() {
  return CATEGORIES.map((c) => ({ id: c.id }));
}

export async function generateMetadata({ params }) {
  const { id } = await params;
  const cat = categoryMeta(id);
  return { title: cat ? `${cat.name} tools — Mediabytez` : "Mediabytez" };
}

export default async function CategoryPage({ params }) {
  const { id } = await params;
  const cat = categoryMeta(id);
  if (!cat) notFound();
  const tools = toolsByCategory(id);

  return (
    <div className="mx-auto max-w-[1400px] px-5 sm:px-8 pt-28 pb-10">
      <div className="flex items-center gap-2 text-[12px] text-muted mb-8">
        <Link href="/tools" className="hover:text-ink flex items-center gap-1.5">
          <Icon name="back" className="w-3.5 h-3.5" /> All tools
        </Link>
      </div>
      <div className="flex items-center gap-4 mb-4">
        <span className="w-12 h-12 rounded-xl bg-paper-2 border border-line grid place-items-center text-ink-soft">
          <Icon name={cat.id} className="w-6 h-6" />
        </span>
        <p className="eyebrow">{tools.length} tools</p>
      </div>
      <h1 className="display text-6xl sm:text-7xl mb-4">{cat.name}</h1>
      <p className="text-ink-soft max-w-xl text-[15px] mb-12">{cat.blurb}</p>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {tools.map((t, i) => (
          <Reveal key={t.slug} delay={i * 0.04}>
            <ToolCard tool={t} />
          </Reveal>
        ))}
      </div>
    </div>
  );
}
