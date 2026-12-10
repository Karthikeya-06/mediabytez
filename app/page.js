import Link from "next/link";
import Hero from "@/components/home/Hero";
import DropZone from "@/components/home/DropZone";
import Reveal from "@/components/ui/Reveal";
import ToolCard from "@/components/ui/ToolCard";
import Icon from "@/components/ui/Icon";
import Manifesto from "@/components/home/Manifesto";
import { CATEGORIES, FEATURED, toolsByCategory, categoryCount, TOTAL_TOOLS } from "@/lib/tools";
import { SUPPORT } from "@/lib/site";

const MARQUEE = [
  "Video editing", "Transitions", "Image compression", "PDF merge",
  "Audio trim", "Color tools", "JSON", "QR codes", "Base64", "Metadata",
  "GIF maker", "Hashing",
];

export default function Home() {
  return (
    <>
      <Hero />

      {/* Marquee */}
      <div className="py-6 border-b border-line overflow-hidden">
        <div className="marquee-track text-muted">
          {[...MARQUEE, ...MARQUEE].map((m, i) => (
            <span key={i} className="mx-6 serif text-2xl font-light">
              {m} <span className="text-accent mx-2">·</span>
            </span>
          ))}
        </div>
      </div>

      <DropZone />

      {/* Featured */}
      <section className="mx-auto max-w-[1400px] px-5 sm:px-8 py-16">
        <Reveal className="flex items-end justify-between mb-10">
          <div>
            <p className="eyebrow mb-3">Start here</p>
            <h2 className="display text-5xl sm:text-6xl">Flagship tools</h2>
          </div>
          <Link href="/tools" className="hidden sm:flex items-center gap-2 text-[13.5px] link-sweep">
            All {TOTAL_TOOLS} tools <Icon name="arrow" className="w-4 h-4" />
          </Link>
        </Reveal>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {FEATURED.map((t, i) => (
            <Reveal key={t.slug} delay={i * 0.06}>
              <ToolCard tool={t} />
            </Reveal>
          ))}
        </div>
      </section>

      {/* Categories */}
      <section id="categories" className="mx-auto max-w-[1400px] px-5 sm:px-8 py-16">
        <Reveal className="mb-12">
          <p className="eyebrow mb-3">The library</p>
          <h2 className="display text-5xl sm:text-6xl max-w-2xl">
            Nine categories. One browser tab.
          </h2>
        </Reveal>

        <div className="space-y-20">
          {CATEGORIES.map((cat, ci) => {
            const tools = toolsByCategory(cat.id);
            const shown = tools.slice(0, 6);
            return (
              <Reveal key={cat.id} className="grid lg:grid-cols-[280px_1fr] gap-8">
                <div className="lg:sticky lg:top-24 self-start">
                  <div className="flex items-center gap-3 mb-4">
                    <span className="serif text-[13px] text-muted">{String(ci + 1).padStart(2, "0")}</span>
                    <span className="w-9 h-9 rounded-lg bg-paper-2 border border-line grid place-items-center text-ink-soft">
                      <Icon name={cat.id} className="w-4.5 h-4.5" />
                    </span>
                  </div>
                  <h3 className="display text-3xl mb-2">{cat.name}</h3>
                  <p className="text-[13.5px] text-muted leading-relaxed mb-4">{cat.blurb}</p>
                  <Link href={`/category/${cat.id}`} className="text-[13px] link-sweep inline-flex items-center gap-1.5">
                    All {categoryCount(cat.id)} {cat.name.toLowerCase()} tools <Icon name="arrow" className="w-3.5 h-3.5" />
                  </Link>
                </div>
                <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
                  {shown.map((t, i) => (
                    <ToolCard key={t.slug} tool={t} index={i} />
                  ))}
                </div>
              </Reveal>
            );
          })}
        </div>
      </section>

      {/* How it works — word-by-word illuminated manifesto */}
      <Manifesto />

      {/* Support / Contribute */}
      {SUPPORT.enabled && (
        <section id="support" className="mx-auto max-w-[1400px] px-5 sm:px-8 py-24">
          <Reveal className="relative overflow-hidden rounded-3xl border border-line bg-paper-2/50 px-6 sm:px-14 py-16 text-center">
            <div className="w-14 h-14 mx-auto mb-6 rounded-2xl bg-accent/12 text-accent grid place-items-center">
              <Icon name="heart" className="w-7 h-7" />
            </div>
            <p className="eyebrow mb-4">Help keep it free</p>
            <h2 className="display text-4xl sm:text-6xl max-w-3xl mx-auto mb-5">Support Mediabytez</h2>
            <p className="text-[15px] sm:text-lg text-ink-soft leading-relaxed max-w-xl mx-auto mb-9">
              {SUPPORT.blurb}
            </p>
            <a
              href={SUPPORT.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2.5 h-12 px-7 rounded-full bg-accent text-white text-[15px] font-medium hover:brightness-110 transition-all"
            >
              <Icon name="coffee" className="w-5 h-5" /> {SUPPORT.label}
            </a>
            <p className="text-[12px] text-muted mt-6">
              100% optional — every tool stays free whether you donate or not. Nothing leaves your device, ever.
            </p>
          </Reveal>
        </section>
      )}
    </>
  );
}
