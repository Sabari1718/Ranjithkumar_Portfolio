"use client";

import type Lenis from "lenis";
import { ScrollTrigger } from "./gsap";

let lenis: Lenis | null = null;

export function setLenis(instance: Lenis | null) {
  lenis = instance;
}

export function getLenis() {
  return lenis;
}

/** Current scroll position (Lenis-aware). */
export function scrollY() {
  return lenis ? lenis.scroll : window.scrollY;
}

/** Smooth scroll to an element, selector or position (instant with reduced motion). */
export function scrollToTarget(target: string | HTMLElement | number, opts: { offset?: number } = {}) {
  const el = typeof target === "string" ? document.querySelector<HTMLElement>(target) : target;
  if (el === null) return;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (lenis) {
    lenis.scrollTo(el, { offset: opts.offset ?? 0, duration: 1.4, force: true, immediate: reduce });
    return;
  }
  const y = typeof el === "number"
    ? el
    : el.getBoundingClientRect().top + window.scrollY - (parseFloat(getComputedStyle(el).scrollMarginTop) || 0) + (opts.offset ?? 0);
  window.scrollTo({ top: y, behavior: reduce ? ("instant" as ScrollBehavior) : "smooth" });
  ScrollTrigger.update();
}

let lockDepth = 0;
/** Reference-counted scroll lock (loader, menu, lightbox). */
export function lockScroll(lock: boolean) {
  lockDepth = Math.max(0, lockDepth + (lock ? 1 : -1));
  const locked = lockDepth > 0;
  if (lenis) {
    if (locked) lenis.stop();
    else lenis.start();
  }
  document.documentElement.classList.toggle("is-locked", locked);
}
