"use client";

import { useRef, useEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

const FROM = {
  up: { opacity: 0, y: 40, scale: 0.98, filter: "blur(10px)" },
  scale: { opacity: 0, y: 24, scale: 0.9, filter: "blur(12px)" },
  left: { opacity: 0, x: -48, filter: "blur(8px)" },
  right: { opacity: 0, x: 48, filter: "blur(8px)" },
  fade: { opacity: 0, filter: "blur(6px)" },
};

/**
 * Scroll-reveal with springy motion + blur-clear.
 * - variant: up | scale | left | right | fade
 * - stagger: animate direct children one-by-one instead of the wrapper
 */
export default function Reveal({
  children,
  as: Tag = "div",
  delay = 0,
  variant = "up",
  stagger = false,
  className = "",
}) {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const from = FROM[variant] || FROM.up;
    const targets = stagger ? Array.from(el.children) : el;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      gsap.set(targets, { opacity: 1, x: 0, y: 0, scale: 1, filter: "none" });
      gsap.set(el, { opacity: 1 });
      return;
    }

    gsap.set(el, { opacity: 1 });
    const anim = gsap.fromTo(
      targets,
      from,
      {
        opacity: 1,
        x: 0,
        y: 0,
        scale: 1,
        filter: "blur(0px)",
        duration: 1.1,
        delay,
        ease: "power3.out",
        stagger: stagger ? 0.1 : 0,
        scrollTrigger: { trigger: el, start: "top 86%", once: true },
      }
    );
    return () => {
      anim.scrollTrigger && anim.scrollTrigger.kill();
      anim.kill();
    };
  }, [delay, variant, stagger]);

  return (
    <Tag ref={ref} className={className} style={{ opacity: 0 }}>
      {children}
    </Tag>
  );
}
