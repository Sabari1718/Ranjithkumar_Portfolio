"use client";

import { useRef, type ReactNode } from "react";
import { gsap, useGSAP, MQ } from "@/lib/gsap";
import { ui } from "@/lib/store";

/**
 * Details of a project opening (back link, labels, facts). They rise into place once
 * the intro or the opening transition has finished; with `stagger`, child by child.
 */
export function HeroDetails({ children, className = "", stagger = false }: { children: ReactNode; className?: string; stagger?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useGSAP(
    () => {
      const el = ref.current;
      if (!el) return;
      const mm = gsap.matchMedia();
      mm.add(MQ.motion, () => {
        const targets = stagger ? [...el.children] : el;
        const tween = gsap.from(targets, { y: 16, opacity: 0, duration: 0.4, stagger: 0.04, delay: 0.05, ease: "settle", paused: true });
        const ready = () => ui.get().introDone && !ui.get().transitioning;
        if (ready()) tween.play();
        const unsub = ui.subscribe(() => ready() && tween.paused() && tween.progress() === 0 && tween.play());
        return () => {
          unsub();
          tween.revert();
        };
      });
      return () => mm.revert();
    },
    { scope: ref },
  );
  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
