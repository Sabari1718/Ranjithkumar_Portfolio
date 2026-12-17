"use client";

import { useEffect, useRef } from "react";

/** Keeps the native cursor: it is better at these. */
const NATIVE = 'input:not([type="checkbox"], [type="color"], [type="range"]), textarea, select, iframe, video, [contenteditable="true"]';

/**
 * The admin's cursor: a lime dot and a ring that trails it. It only listens, so it can
 * never block a click, a drag or typing, and the native cursor returns whenever the mouse
 * leaves, a touch begins, or motion is reduced.
 */
export function AdminCursor() {
  const dot = useRef<HTMLSpanElement>(null);
  const ring = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const html = document.documentElement;
    const media = window.matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
    const d = dot.current!;
    const r = ring.current!;
    const at = { x: 0, y: 0, rx: 0, ry: 0 };
    let frame = 0;
    let on = false;

    const place = (el: HTMLElement, x: number, y: number) => (el.style.transform = `translate3d(${x}px, ${y}px, 0)`);
    const tick = () => {
      at.rx += (at.x - at.rx) * 0.28;
      at.ry += (at.y - at.ry) * 0.28;
      place(r, at.rx, at.ry);
      frame = Math.abs(at.x - at.rx) + Math.abs(at.y - at.ry) > 0.2 ? requestAnimationFrame(tick) : 0;
    };
    const off = () => {
      on = false;
      html.classList.remove("ad-cursor");
      cancelAnimationFrame(frame);
      frame = 0;
    };
    const move = (e: PointerEvent) => {
      if (!media.matches || e.pointerType !== "mouse") return off();
      at.x = e.clientX;
      at.y = e.clientY;
      if (!on) {
        on = true;
        at.rx = at.x;
        at.ry = at.y;
        html.classList.add("ad-cursor");
      }
      const el = e.target instanceof Element ? e.target : null;
      const native = Boolean(el?.closest(NATIVE));
      d.toggleAttribute("data-on", !native);
      r.toggleAttribute("data-on", !native);
      r.dataset.mode = el?.closest('[data-kind^="danger"], [data-danger]') ? "danger" : el?.closest("[data-grab]") ? "grab" : el?.closest("a, button, label, summary, [role=menuitem], [role=option], [role=switch]") ? "link" : "";
      place(d, at.x, at.y);
      if (!frame) frame = requestAnimationFrame(tick);
    };
    const press = (e: PointerEvent) => r.toggleAttribute("data-down", e.type === "pointerdown");
    const leave = (e: PointerEvent) => !e.relatedTarget && off();

    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerdown", press, { passive: true });
    window.addEventListener("pointerup", press, { passive: true });
    document.addEventListener("pointerout", leave);
    window.addEventListener("blur", off);
    media.addEventListener("change", off);
    return () => {
      off();
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", press);
      window.removeEventListener("pointerup", press);
      document.removeEventListener("pointerout", leave);
      window.removeEventListener("blur", off);
      media.removeEventListener("change", off);
    };
  }, []);

  return (
    <>
      <span ref={ring} aria-hidden="true" className="ad-pointer" data-part="ring">
        <i />
      </span>
      <span ref={dot} aria-hidden="true" className="ad-pointer" data-part="dot">
        <i />
      </span>
    </>
  );
}
