"use client";

import { useRef, type ReactNode } from "react";
import { gsap, useGSAP, MQ } from "@/lib/gsap";

/**
 * Moves its content against the scroll by `speed` (fraction of the viewport height).
 * Scrubbed, so it costs nothing while idle; disabled with reduced motion.
 */
export function Parallax({
  children,
  speed = 0.15,
  className = "",
  scale = 1,
}: {
  children: ReactNode;
  speed?: number;
  className?: string;
  /** Start slightly zoomed in, settling to 1 (keeps covered images from showing edges). */
  scale?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MQ.motion, () => {
        const el = ref.current;
        if (!el) return;
        gsap.fromTo(
          el,
          { yPercent: speed * 100 * 0.5, scale },
          {
            yPercent: -speed * 100 * 0.5,
            scale: 1,
            ease: "none",
            scrollTrigger: { trigger: el.parentElement ?? el, start: "top bottom", end: "bottom top", scrub: true },
          },
        );
      });
      return () => mm.revert();
    },
    { scope: ref },
  );
  return (
    <div ref={ref} className={`will-change-transform ${className}`}>
      {children}
    </div>
  );
}
