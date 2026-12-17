"use client";

/**
 * Scroll velocity shared by velocity-reactive artwork (rails and work chapters skew).
 * SmoothScroll feeds it from Lenis; without Lenis (touch, reduced motion) it is derived
 * from native scroll deltas. Readers sample `get()` in their own animation frame.
 */
let value = 0;
let lastY = 0;
let lastT = 0;

export const velocity = {
  /** Pixels per frame-ish, clamped to ±60 and smoothed. */
  get: () => value,
  set(v: number) {
    value = Math.max(-60, Math.min(60, v));
  },
  /** Native fallback: call from a scroll listener. */
  fromNative() {
    const now = performance.now();
    const y = window.scrollY;
    const dt = Math.max(1, now - lastT);
    if (lastT) velocity.set(((y - lastY) / dt) * 16);
    lastY = y;
    lastT = now;
  },
  /** Ease back to rest when scrolling stops (call once per frame). */
  decay() {
    value *= 0.9;
    if (Math.abs(value) < 0.01) value = 0;
  },
};
