"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { TOOLS, TOTAL_TOOLS } from "@/lib/tools";
import { useApp } from "@/components/providers/AppProvider";
import Icon from "@/components/ui/Icon";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

/* Gradient per category — gives each "work tile" its own colour. */
const GRAD = {
  video: ["#ff4d97", "#8b5cf6"],
  audio: ["#8b5cf6", "#38bdf8"],
  image: ["#38bdf8", "#34d399"],
  pdf: ["#fbbf24", "#ff4d97"],
  documents: ["#34d399", "#38bdf8"],
  data: ["#6366f1", "#ff4d97"],
  developer: ["#64748b", "#8b5cf6"],
  text: ["#fb7185", "#fbbf24"],
  design: ["#e879f9", "#38bdf8"],
  utilities: ["#2dd4bf", "#6366f1"],
};
const grad = (cat) => {
  const g = GRAD[cat] || ["#ff4d97", "#8b5cf6"];
  return `linear-gradient(135deg, ${g[0]}, ${g[1]})`;
};

function Tile({ tool }) {
  return (
    <div className="w-[clamp(150px,15vw,210px)] rounded-2xl overflow-hidden border border-line bg-paper-2 shadow-[0_8px_30px_-16px_rgba(0,0,0,0.3)]">
      <div className="h-[86px] flex items-center justify-center" style={{ background: grad(tool.category) }}>
        <Icon name={tool.category} className="w-8 h-8 text-white" />
      </div>
      <div className="px-3 py-2.5">
        <p className="text-[12px] font-semibold truncate text-ink">{tool.name}</p>
        <p className="text-[10px] text-muted capitalize">{tool.category}</p>
      </div>
    </div>
  );
}

/* One vertically-scrolling column of tiles (doubled for a seamless loop). */
function Column({ tiles, dir = "up", className = "" }) {
  return (
    <div className={`overflow-hidden ${className}`} style={{ maskImage: "linear-gradient(to bottom, transparent, #000 12%, #000 88%, transparent)", WebkitMaskImage: "linear-gradient(to bottom, transparent, #000 12%, #000 88%, transparent)" }}>
      <div className={`flex flex-col gap-4 ${dir === "up" ? "wall-up" : "wall-down"}`}>
        {[...tiles, ...tiles].map((t, i) => (
          <Tile key={i} tool={t} />
        ))}
      </div>
    </div>
  );
}

export default function Hero() {
  const root = useRef(null);
  const { setPaletteOpen } = useApp();

  const live = TOOLS.filter((t) => t.live);
  const colA = live.filter((_, i) => i % 4 === 0);
  const colB = live.filter((_, i) => i % 4 === 1);
  const colC = live.filter((_, i) => i % 4 === 2);
  const colD = live.filter((_, i) => i % 4 === 3);

  useEffect(() => {
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: "power4.out" } });
      tl.from(".h-chip", { opacity: 0, y: 14, duration: 0.6 })
        .from(".h-mark", { scale: 0, duration: 0.6, ease: "back.out(2)" }, "-=0.3")
        .from(".h-line > *", { yPercent: 120, duration: 1.0, stagger: 0.09 }, "-=0.2")
        .from(".h-sub", { opacity: 0, y: 18, duration: 0.7 }, "-=0.4")
        .from(".h-cta", { opacity: 0, y: 16, duration: 0.6, stagger: 0.1 }, "-=0.35")
        .from(".h-foot", { opacity: 0, duration: 0.7 }, "-=0.3");

      if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        // Walls fly apart + hero content parallax as you scroll away.
        gsap.to(".wall-left", {
          xPercent: -40, rotateY: 35, opacity: 0.2, ease: "none",
          scrollTrigger: { trigger: root.current, start: "top top", end: "bottom top", scrub: 0.6 },
        });
        gsap.to(".wall-right", {
          xPercent: 40, rotateY: -35, opacity: 0.2, ease: "none",
          scrollTrigger: { trigger: root.current, start: "top top", end: "bottom top", scrub: 0.6 },
        });
        gsap.to(".hero-content", {
          yPercent: -12, opacity: 0.2, ease: "none",
          scrollTrigger: { trigger: root.current, start: "top top", end: "bottom top", scrub: true },
        });
      }
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <section ref={root} className="relative overflow-hidden bg-paper min-h-[100svh] flex items-center">
      {/* 3D walls of work */}
      <div className="absolute inset-0 pointer-events-none select-none" style={{ perspective: "1600px" }}>
        <div
          className="wall-left absolute top-1/2 -translate-y-1/2 left-[-2%] flex gap-4 opacity-90"
          style={{ transformOrigin: "left center", transform: "rotateY(22deg)" }}
        >
          <Column tiles={colA} dir="up" className="h-[120vh]" />
          <Column tiles={colB} dir="down" className="h-[120vh] hidden sm:block" />
        </div>
        <div
          className="wall-right absolute top-1/2 -translate-y-1/2 right-[-2%] flex gap-4 opacity-90"
          style={{ transformOrigin: "right center", transform: "rotateY(-22deg)" }}
        >
          <Column tiles={colC} dir="down" className="h-[120vh] hidden sm:block" />
          <Column tiles={colD} dir="up" className="h-[120vh]" />
        </div>
      </div>

      {/* readability wash behind the centre */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{ background: "radial-gradient(ellipse 58% 72% at 50% 50%, var(--paper) 52%, color-mix(in srgb, var(--paper) 72%, transparent) 70%, transparent 86%)" }}
      />

      <div className="hero-content relative mx-auto max-w-[900px] px-5 sm:px-8 py-24 text-center w-full">
        <div className="h-chip inline-flex items-center gap-2 h-8 px-3.5 rounded-full glass text-[12px] font-medium text-ink-soft mb-8">
          <span className="w-2 h-2 rounded-full bg-[color:var(--ok)] shadow-[0_0_8px_var(--ok)]" />
          Free · Private · 100% in your browser
        </div>

        <div className="h-mark mx-auto mb-7 w-14 h-14 rounded-2xl grid place-items-center text-white text-2xl font-serif shadow-[0_10px_30px_-10px_rgba(0,0,0,0.4)]"
          style={{ background: "linear-gradient(135deg, var(--neon-1), var(--neon-2) 55%, var(--neon-3))" }}>
          m
        </div>

        <h1 className="display text-[clamp(2.6rem,8vw,6rem)] text-ink">
          <span className="h-line block overflow-hidden"><span className="block">Every creative tool,</span></span>
          <span className="h-line block overflow-hidden">
            <span className="block">right in your <span className="mark-hi">browser.</span></span>
          </span>
        </h1>

        <p className="h-sub mt-7 max-w-lg mx-auto text-[16px] leading-relaxed text-ink-soft">
          Video editing with effects and transitions, audio, images, PDFs, data and
          developer tools — finished on your device in seconds. No sign-up, no upload,
          nothing ever leaves your machine.
        </p>

        <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
          <Link href="/tools/video-editor" className="h-cta inline-flex items-center gap-2 h-12 px-7 rounded-full pill-dark text-[15px]">
            <Icon name="video" className="w-5 h-5" /> Open the video editor
          </Link>
          <button onClick={() => setPaletteOpen(true)} className="h-cta inline-flex items-center gap-2 h-12 px-6 rounded-full pill-light text-[15px]">
            <Icon name="search" className="w-4 h-4" /> Search all tools
          </button>
        </div>

        <p className="h-foot eyebrow mt-8">{TOTAL_TOOLS}+ tools · no account, ever</p>
      </div>
    </section>
  );
}
