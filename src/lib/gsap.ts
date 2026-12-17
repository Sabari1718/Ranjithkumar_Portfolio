"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { CustomEase } from "gsap/CustomEase";
import { Flip } from "gsap/Flip";
import { useGSAP } from "@gsap/react";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger, SplitText, CustomEase, Flip, useGSAP);
  // House easings: a long cinematic in-out and a soft settle.
  CustomEase.create("cine", "0.77, 0, 0.18, 1");
  CustomEase.create("settle", "0.16, 1, 0.3, 1");
  gsap.defaults({ ease: "settle", duration: 1 });
  ScrollTrigger.config({ ignoreMobileResize: true });
  // Sections can mount out of order (client-only variants swap in after hydration),
  // so refresh triggers in page order rather than creation order: a pin created late
  // must still push down the triggers below it.
  ScrollTrigger.addEventListener("refreshInit", () => {
    ScrollTrigger.sort();
  });
  // Note: one-shot reveals use toggleActions "play none none none", never `once: true`.
  // A `once` trigger kills itself inside refresh() when the page loads already scrolled
  // past it (e.g. /#about), which shrinks the trigger list mid-loop and throws in GSAP.
}

/**
 * Lazy images inside a collapsed clip-path never start loading (IntersectionObserver
 * applies ancestor clip-paths), so they would pop in halfway through a reveal. Switch
 * them to eager once their container is about a screen away. Call inside a gsap context.
 */
export function warmImages(el: Element) {
  const warm = () =>
    el.querySelectorAll<HTMLImageElement>("img[loading='lazy']").forEach((img) => {
      img.loading = "eager";
    });
  return ScrollTrigger.create({ trigger: el, start: "top bottom+=100%", onEnter: warm, onEnterBack: warm, onLeave: warm });
}

let refreshQueued = 0;
/** Coalesce a full ScrollTrigger refresh into the next frame (after late-mounted pins). */
export function queueRefresh() {
  if (typeof window === "undefined" || refreshQueued) return;
  refreshQueued = requestAnimationFrame(() => {
    refreshQueued = 0;
    ScrollTrigger.refresh();
  });
}

/** Media conditions shared by every gsap.matchMedia() call. */
export const MQ = {
  motion: "(prefers-reduced-motion: no-preference)",
  reduce: "(prefers-reduced-motion: reduce)",
  desktop: "(min-width: 1024px)",
  mobile: "(max-width: 1023px)",
  fine: "(hover: hover) and (pointer: fine)",
} as const;

export { gsap, ScrollTrigger, SplitText, CustomEase, Flip, useGSAP };
