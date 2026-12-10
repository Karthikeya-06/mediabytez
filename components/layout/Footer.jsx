import Link from "next/link";
import { CATEGORIES } from "@/lib/tools";
import { SUPPORT } from "@/lib/site";

export default function Footer() {
  return (
    <footer className="bg-film text-film-paper mt-32">
      <div className="mx-auto max-w-[1400px] px-5 sm:px-8 py-20">
        <div className="grid md:grid-cols-[1.4fr_1fr_1fr_1.1fr] gap-12">
          <div>
            <div className="flex items-center gap-2.5 mb-5">
              <span
                className="w-7 h-7 rounded-lg grid place-items-center text-[13px] font-serif text-white"
                style={{ background: "linear-gradient(135deg, var(--neon-1), var(--neon-2) 55%, var(--neon-3))" }}
              >
                m
              </span>
              <span className="text-[15px] font-semibold lowercase">mediabytez</span>
            </div>
            <p className="serif text-3xl font-light leading-tight max-w-sm">
              Every creative tool, running where your files already are.
            </p>
            <p className="mt-6 text-sm text-film-paper/50 max-w-sm">
              No sign-up, no upload, no API keys. Everything is processed on your device and nothing ever leaves it.
            </p>
          </div>

          <div>
            <p className="eyebrow text-film-paper/40 mb-5">Categories</p>
            <ul className="space-y-2.5 text-sm text-film-paper/70">
              {CATEGORIES.slice(0, 6).map((c) => (
                <li key={c.id}>
                  <Link href={`/category/${c.id}`} className="link-sweep hover:text-film-paper">{c.name}</Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="eyebrow text-film-paper/40 mb-5">Mediabytez</p>
            <ul className="space-y-2.5 text-sm text-film-paper/70">
              <li><Link href="/tools" className="link-sweep hover:text-film-paper">All tools</Link></li>
              <li><Link href="/tools/video-editor" className="link-sweep hover:text-film-paper">Video editor</Link></li>
              <li><Link href="/favorites" className="link-sweep hover:text-film-paper">Favorites</Link></li>
              <li><Link href="/#privacy" className="link-sweep hover:text-film-paper">How it works</Link></li>
            </ul>
          </div>

          {SUPPORT.enabled && (
            <div>
              <p className="eyebrow text-film-paper/40 mb-5">Support</p>
              <p className="text-sm text-film-paper/60 leading-relaxed mb-5">
                {SUPPORT.blurb}
              </p>
              <a
                href={SUPPORT.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 h-10 px-4 rounded-full bg-accent text-white text-[13px] font-medium hover:brightness-110 transition-all"
              >
                ☕ {SUPPORT.label}
              </a>
            </div>
          )}
        </div>

        <div className="mt-16 pt-8 border-t border-film-paper/15 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-film-paper/40">
          <span>© 2026 Mediabytez. Built for the browser.</span>
          <span>Nothing leaves your device.</span>
        </div>
      </div>
    </footer>
  );
}
