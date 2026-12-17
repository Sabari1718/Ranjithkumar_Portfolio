"use client";

import { useRef, type ElementType, type ReactNode, type RefObject } from "react";
import { gsap, SplitText, useGSAP, MQ } from "@/lib/gsap";
import { ui } from "@/lib/store";

/** Intro-held reveals wait for the loader and for project transitions to finish. */
const held = () => !ui.get().introDone || ui.get().transitioning;

type Props = {
  children: ReactNode;
  as?: ElementType;
  className?: string;
  /** "lines" rises line by line; "chars" rises letter by letter with a 3D tilt. */
  by?: "lines" | "chars" | "words";
  delay?: number;
  /** Seconds per line, word or letter (by default 1.2, letters 1.1). */
  duration?: number;
  /** Seconds between items, or { amount } to spread a total over all of them. */
  stagger?: number | gsap.StaggerVars;
  /** Start when the element enters the viewport (default) or immediately. */
  onScroll?: boolean;
  start?: string;
  id?: string;
  /** Wait for the intro / a project transition before playing (page openings). */
  hold?: boolean;
};

/**
 * Masked text reveal with GSAP SplitText. Text stays readable for screen readers
 * (SplitText keeps an aria-label) and is shown as-is with reduced motion or no JS.
 */
export function SplitReveal({
  children,
  as = "div",
  className,
  by = "lines",
  delay = 0,
  duration,
  stagger,
  onScroll = true,
  start = "top 88%",
  id,
  hold = false,
}: Props) {
  const ref = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const el = ref.current;
      if (!el) return;
      const mm = gsap.matchMedia();
      mm.add(MQ.reduce, () => {
        el.dataset.revealed = "";
      });
      mm.add(MQ.motion, () => {
        let split: SplitText | null = null;
        let tween: gsap.core.Tween | null = null;
        let played = false;
        let alive = true;
        const unsub = hold ? ui.subscribe(() => !held() && tween?.paused() && !played && tween.play()) : null;
        const build = () => {
          split = SplitText.create(el, {
            type: by === "lines" ? "lines" : by === "words" ? "lines,words" : "lines,words,chars",
            mask: "lines",
            linesClass: "split-line",
            autoSplit: true,
            onSplit(self) {
              // Re-splits (resize, font swap) after the reveal keep the text in place.
              if (played) return;
              const targets = by === "chars" ? self.chars : by === "words" ? self.words : self.lines;
              tween?.kill();
              el.dataset.revealed = "";
              tween = gsap.from(targets, {
                yPercent: 145,
                rotateX: by === "chars" ? -70 : 0,
                rotate: by === "lines" ? 2.5 : 0,
                transformOrigin: "0% 100%",
                duration: duration ?? (by === "chars" ? 1.1 : 1.2),
                stagger: stagger ?? (by === "chars" ? 0.025 : by === "words" ? 0.04 : 0.09),
                delay,
                ease: "settle",
                paused: hold && held(),
                onComplete: () => {
                  played = true;
                },
                ...(onScroll ? { scrollTrigger: { trigger: el, start, toggleActions: "play none none none" } } : {}),
              });
              return tween;
            },
          });
        };
        // Split once fonts are ready so lines break where they will finally break.
        const whenReady = () => {
          if (document.fonts?.status === "loaded") build();
          else document.fonts.ready.then(() => alive && build());
        };
        // Splitting measures every letter, so text further down waits until the visitor
        // is within a screen of it instead of adding to the work of opening the page.
        let near: IntersectionObserver | null = null;
        if (onScroll) {
          near = new IntersectionObserver(
            ([e]) => {
              if (!e.isIntersecting && e.boundingClientRect.top > 0) return;
              near?.disconnect();
              whenReady();
            },
            { rootMargin: "100% 50%" },
          );
          near.observe(el);
        } else whenReady();
        return () => {
          alive = false;
          near?.disconnect();
          unsub?.();
          tween?.kill();
          split?.revert();
        };
      });
      return () => mm.revert();
    },
    { scope: ref },
  );

  const Comp = as as "div";
  return (
    <Comp ref={ref as RefObject<HTMLDivElement>} className={className} data-reveal id={id}>
      {children}
    </Comp>
  );
}
