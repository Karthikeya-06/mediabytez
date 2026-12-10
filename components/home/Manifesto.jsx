"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

/* The copy, as segments. `mark` renders a hand-drawn highlight. */
const SEGMENTS = [
  { t: "Mediabytez runs entirely in your browser. Your files are " },
  { t: "never uploaded", mark: "hi" },
  { t: " — every edit happens on your own device, so " },
  { t: "nothing ever leaves your machine", mark: "circle" },
  { t: ". No sign-up, no accounts, no API keys, no servers watching. Just real creative tools that are " },
  { t: "free, forever", mark: "hi" },
  { t: "." },
];

function CircleWord({ children }) {
  return (
    <span className="mark-circle">
      {children}
      <svg
        className="pointer-events-none absolute left-[-6%] top-[-18%] w-[112%] h-[136%]"
        viewBox="0 0 200 60"
        fill="none"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          d="M100 6 C40 4 10 18 10 30 C10 46 60 56 108 55 C168 54 194 40 190 26 C187 14 150 6 96 8"
          stroke="var(--mark-pink)"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </svg>
    </span>
  );
}

export default function Manifesto() {
  const root = useRef(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const words = el.querySelectorAll(".word");
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      gsap.set(words, { opacity: 1 });
      return;
    }
    gsap.set(words, { opacity: 0.18 });
    const anim = gsap.to(words, {
      opacity: 1,
      ease: "none",
      stagger: 0.5,
      scrollTrigger: {
        trigger: el,
        start: "top 72%",
        end: "bottom 65%",
        scrub: 0.5,
      },
    });
    return () => {
      anim.scrollTrigger && anim.scrollTrigger.kill();
      anim.kill();
    };
  }, []);

  let wordKey = 0;
  const renderWords = (text) =>
    text.split(/(\s+)/).map((chunk, i) => {
      if (/^\s+$/.test(chunk)) return chunk;
      return (
        <span key={wordKey++} className="word inline-block">
          {chunk}
        </span>
      );
    });

  return (
    <section id="privacy" className="bg-paper py-32 sm:py-40">
      <div className="mx-auto max-w-[1100px] px-5 sm:px-8">
        <p className="eyebrow mb-8">How it works</p>
        <h2
          ref={root}
          className="display text-[clamp(1.9rem,4.6vw,3.6rem)] leading-[1.18] text-ink max-w-5xl"
          style={{ fontWeight: 500 }}
        >
          {SEGMENTS.map((seg, i) => {
            if (seg.mark === "hi") {
              return (
                <span key={i} className="mark-hi">
                  {renderWords(seg.t)}
                </span>
              );
            }
            if (seg.mark === "circle") {
              return <CircleWord key={i}>{renderWords(seg.t)}</CircleWord>;
            }
            return <span key={i}>{renderWords(seg.t)}</span>;
          })}
        </h2>
      </div>
    </section>
  );
}
