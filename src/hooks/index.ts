"use client";

import { useEffect, useState, useSyncExternalStore, type RefObject } from "react";
import { toMonth } from "@/lib/duration";

function subscribeMedia(query: string) {
  return (cb: () => void) => {
    const mql = window.matchMedia(query);
    mql.addEventListener("change", cb);
    return () => mql.removeEventListener("change", cb);
  };
}

/** Hydration-safe media query: uses `serverValue` for the server render and hydration pass. */
export function useMediaQuery(query: string, serverValue = false) {
  return useSyncExternalStore(
    subscribeMedia(query),
    () => window.matchMedia(query).matches,
    () => serverValue,
  );
}

export const useReducedMotion = () => useMediaQuery("(prefers-reduced-motion: reduce)");
export const useFinePointer = () => useMediaQuery("(hover: hover) and (pointer: fine)");
export const useIsDesktop = () => useMediaQuery("(min-width: 1024px)");

const buildMonth = Number(process.env.BUILD_MONTH);
function subscribeReturn(cb: () => void) {
  document.addEventListener("visibilitychange", cb);
  return () => document.removeEventListener("visibilitychange", cb);
}
/**
 * The visitor's current month (see lib/duration), checked again when they return to the tab.
 * The server render and hydration use the month of the build, so both always agree and the
 * pages stay static.
 */
export const useCurrentMonth = () => useSyncExternalStore(subscribeReturn, () => toMonth(new Date()), () => buildMonth);

let webglCache: boolean | null = null;
export function detectWebGL() {
  if (webglCache !== null) return webglCache;
  try {
    const c = document.createElement("canvas");
    webglCache = !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    webglCache = false;
  }
  return webglCache;
}
const noop = () => () => {};
/** True when WebGL is available (false during SSR/hydration). */
export function useWebGL() {
  return useSyncExternalStore(noop, detectWebGL, () => false);
}

/** Becomes true once the element comes near the viewport, then stays true. */
export function useInViewOnce(ref: RefObject<Element | null>, rootMargin = "0px") {
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || seen) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setSeen(true);
          io.disconnect();
        }
      },
      { rootMargin },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [ref, rootMargin, seen]);
  return seen;
}

/** Live visibility (used to pause WebGL render loops off-screen). */
export function useInView(ref: RefObject<Element | null>, rootMargin = "0px") {
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { rootMargin });
    io.observe(el);
    return () => io.disconnect();
  }, [ref, rootMargin]);
  return inView;
}

/** Deterministic pseudo-random in [0, 1) for a given seed (safe for SSR/hydration). */
export function seeded(seed: number) {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
}
