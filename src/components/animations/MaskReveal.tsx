"use client";

import { useRef, type ReactNode } from "react";
import { gsap, useGSAP, MQ, warmImages } from "@/lib/gsap";

type From = "bottom" | "top" | "left" | "right" | "center";

const start: Record<From, string> = {
  bottom: "inset(100% 0% 0% 0%)",
  top: "inset(0% 0% 100% 0%)",
  left: "inset(0% 100% 0% 0%)",
  right: "inset(0% 0% 0% 100%)",
  center: "inset(18% 18% 18% 18%)",
};

/**
 * Reveals its content through a growing clip-path when it scrolls into view, while the
 * content itself settles from a slight zoom (a "camera" push-in).
 */
export function MaskReveal({
  children,
  from = "bottom",
  className = "",
  delay = 0,
  duration = 1.4,
}: {
  children: ReactNode;
  from?: From;
  className?: string;
  delay?: number;
  duration?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MQ.motion, () => {
        const el = ref.current;
        if (!el) return;
        const inner = el.firstElementChild;
        warmImages(el);
        const tl = gsap.timeline({ scrollTrigger: { trigger: el, start: "top 90%", toggleActions: "play none none none" }, delay });
        tl.fromTo(el, { clipPath: start[from] }, { clipPath: "inset(0% 0% 0% 0%)", duration, ease: "cine" });
        if (inner) tl.from(inner, { scale: 1.18, duration: duration + 0.4, ease: "settle" }, 0);
      });
      return () => mm.revert();
    },
    { scope: ref },
  );
  return (
    <div ref={ref} className={`overflow-hidden ${className}`}>
      {children}
    </div>
  );
}
