"use client";

import { useEffect, useRef } from "react";
import { gsap } from "@/lib/gsap";
import { ui, type CursorMode } from "@/lib/store";

/** data-cursor values → variants ("view"/"open" are older names for Play, "hover" for link). */
const MODES: Record<string, CursorMode> = {
  play: "play",
  view: "play",
  open: "play",
  link: "link",
  hover: "link",
  drag: "drag",
  close: "close",
  hidden: "hidden",
};

/**
 * The custom cursor, for fine pointers only (touch screens keep native behaviour, and
 * the native cursor stays until this one is running).
 *
 * Two layers move on damped springs in one GSAP ticker; nothing re-renders React:
 * - the dot: a small point that follows the pointer almost exactly;
 * - the ring: trails behind it, stretches along its direction of travel, and morphs.
 *
 * Variants: over artwork (data-cursor="play") the ring becomes a large Play button
 * that keeps following the pointer, with elastic scaling and a tilt from horizontal speed.
 * Over links and buttons it widens and is pulled towards the target (magnetic); elements
 * with data-cursor-stick are outlined by it. "drag" and "close" show a label; "hidden"
 * hides both layers. Pressing compresses the ring and sends out a ripple; letting go
 * restores it on a spring.
 */
export function Cursor() {
  const ring = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const face = useRef<HTMLDivElement>(null);
  const icon = useRef<HTMLDivElement>(null);
  const dot = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLSpanElement>(null);
  const ripples = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
    if (!fine.matches) return;
    const rg = ring.current!;
    const b = body.current!;
    const fc = face.current!;
    const ic = icon.current!;
    const dt = dot.current!;
    const html = document.documentElement;
    html.classList.add("has-cursor");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const mouse = { x: -200, y: -200 };
    const ringPos = { x: -200, y: -200 };
    const ringVel = { x: 0, y: 0 };
    const dotPos = { x: -200, y: -200 };
    const dotVel = { x: 0, y: 0 };
    let mode: CursorMode = "default";
    let magnet: HTMLElement | null = null;
    let stick = false;
    let visible = false;
    let pressed = false;
    let scrollPulse = 0;
    let scrollY = window.scrollY;
    const timers: number[] = [];

    const setMode = (next: CursorMode, text = "") => {
      if (label.current) label.current.textContent = text;
      if (next !== mode) {
        mode = next;
        rg.dataset.mode = next;
        dt.dataset.mode = next;
      }
      if (!stick) fc.style.removeProperty("--stick");
    };

    const resolve = (el: Element | null) => {
      const override = ui.get().cursor;
      if (override) {
        magnet = null;
        stick = false;
        return setMode(override.mode, override.label ?? "");
      }
      const target = el?.closest<HTMLElement>("[data-cursor], a, button, [role=button], input, textarea, select, label");
      if (!target) {
        magnet = null;
        stick = false;
        return setMode("default");
      }
      const kind = MODES[target.dataset.cursor ?? ""] ?? "link";
      magnet = kind === "link" ? target : null;
      stick = kind === "link" && target.hasAttribute("data-cursor-stick");
      if (stick) {
        const r = target.getBoundingClientRect();
        fc.style.setProperty("--stick", `${Math.max(r.width, r.height) + 14}px`);
      }
      setMode(kind, kind === "drag" ? (target.dataset.cursorLabel ?? "Drag") : kind === "close" ? "Close" : "");
    };

    const show = (on: boolean) => {
      visible = on;
      gsap.to([rg, dt], { autoAlpha: on ? 1 : 0, duration: 0.3, overwrite: "auto" });
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      mouse.x = e.clientX;
      mouse.y = e.clientY;
      if (!visible) {
        ringPos.x = dotPos.x = mouse.x;
        ringPos.y = dotPos.y = mouse.y;
        show(true);
      }
    };
    const onOver = (e: PointerEvent) => resolve(e.target as Element | null);
    const onOut = (e: PointerEvent) => {
      if (!e.relatedTarget) show(false);
    };
    const onDown = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      pressed = true;
      gsap.to(b, { scale: mode === "play" ? 0.84 : 0.72, duration: 0.18, ease: "power2.out", overwrite: true });
      gsap.to(dt.querySelector("[data-dot-core]"), { scale: 0.5, duration: 0.18, ease: "power2.out", overwrite: true });
      if (reduce || mode === "hidden" || mode === "drag") return;
      const ripple = document.createElement("span");
      const size = mode === "play" ? 96 : 48;
      ripple.className = "absolute rounded-full border-2 border-accent";
      ripple.style.cssText = `left:${ringPos.x - size / 2}px;top:${ringPos.y - size / 2}px;width:${size}px;height:${size}px;`;
      ripples.current?.appendChild(ripple);
      gsap.fromTo(
        ripple,
        { scale: 0.7, opacity: 0.9 },
        { scale: 2.4, opacity: 0, duration: 0.8, ease: "power3.out", onComplete: () => ripple.remove() },
      );
    };
    const onUp = () => {
      if (!pressed) return;
      pressed = false;
      gsap.to(b, { scale: 1, duration: 0.9, ease: "elastic.out(1, 0.38)", overwrite: true });
      gsap.to(dt.querySelector("[data-dot-core]"), { scale: 1, duration: 0.6, ease: "elastic.out(1, 0.45)", overwrite: true });
    };
    // A click can open a viewer or a page under a pointer that has not moved, and no
    // pointerover follows: look again at what is under it once things have settled.
    const onClick = () => {
      timers.forEach(clearTimeout);
      timers.length = 0;
      for (const ms of [80, 900, 1800]) timers.push(window.setTimeout(() => resolve(document.elementFromPoint(mouse.x, mouse.y)), ms));
    };
    const onLeaveWindow = () => show(false);
    const onScroll = () => {
      const nextY = window.scrollY;
      if (visible) resolve(document.elementFromPoint(mouse.x, mouse.y));
      if (!reduce) scrollPulse = gsap.utils.clamp(-0.36, 0.36, scrollPulse + (nextY - scrollY) * 0.013);
      scrollY = nextY;
    };
    const unsub = ui.subscribe(() => resolve(document.elementFromPoint(mouse.x, mouse.y)));

    // Damped springs advanced by elapsed time (the same feel at 60 and 120 Hz).
    // Stiffer and without overshoot when motion is reduced.
    const ringK = reduce ? 0.45 : 0.16;
    const ringD = reduce ? 0.5 : 0.7;
    const dotK = reduce ? 1 : 0.5;
    const dotD = reduce ? 0 : 0.5;
    let angle = 0;
    let tilt = 0;
    const tick = (_t: number, deltaMs: number) => {
      const steps = Math.min(4, Math.max(1, deltaMs / 16.67));
      let tx = mouse.x;
      let ty = mouse.y;
      if (magnet) {
        if (!magnet.isConnected) magnet = null;
        else {
          const r = magnet.getBoundingClientRect();
          // pulled towards the target's centre; outlined targets are held almost on it
          const pull = stick ? 0.82 : 0.28;
          tx += (r.left + r.width / 2 - tx) * pull;
          ty += (r.top + r.height / 2 - ty) * pull;
        }
      }
      for (let i = 0; i < steps; i++) {
        ringVel.x = (ringVel.x + (tx - ringPos.x) * ringK) * ringD;
        ringVel.y = (ringVel.y + (ty - ringPos.y) * ringK) * ringD;
        ringPos.x += ringVel.x;
        ringPos.y += ringVel.y;
        dotVel.x = (dotVel.x + (mouse.x - dotPos.x) * dotK) * dotD;
        dotVel.y = (dotVel.y + (mouse.y - dotPos.y) * dotK) * dotD;
        dotPos.x += dotVel.x;
        dotPos.y += dotVel.y;
        if (reduce) {
          dotPos.x = mouse.x;
          dotPos.y = mouse.y;
        }
      }
      const speed = Math.hypot(ringVel.x, ringVel.y);
      if (speed > 0.4) angle = (Math.atan2(ringVel.y, ringVel.x) * 180) / Math.PI;
      // stretch along the direction of travel, less for the big Play disc
      const limit = mode === "play" ? 0.14 : mode === "link" ? 0.1 : 0.32;
      const stretch = reduce || pressed ? 0 : Math.min(speed * (mode === "default" ? 0.022 : 0.009), limit);
      scrollPulse *= Math.exp(-deltaMs / 150);
      const scrollStretch = mode === "default" && !pressed ? Math.abs(scrollPulse) : 0;
      rg.style.transform = `translate3d(${ringPos.x}px, ${ringPos.y + scrollStretch * scrollPulse * 35}px, 0) scale(${1 - scrollStretch * 0.4}, ${1 + scrollStretch}) rotate(${angle}deg) scale(${1 + stretch}, ${1 - stretch * 0.55}) rotate(${-angle}deg)`;
      tilt += ((reduce ? 0 : gsap.utils.clamp(-22, 22, ringVel.x * 1.4)) - tilt) * 0.2;
      ic.style.transform = `translateX(${gsap.utils.clamp(-6, 6, ringVel.x * 0.25)}px) rotate(${tilt}deg)`;
      const ds = Math.hypot(dotVel.x, dotVel.y);
      const dAngle = (Math.atan2(dotVel.y, dotVel.x) * 180) / Math.PI;
      const dStretch = reduce ? 0 : Math.min(ds * 0.05, 0.6);
      dt.style.transform = `translate3d(${dotPos.x}px, ${dotPos.y}px, 0) rotate(${dAngle}deg) scale(${1 + dStretch}, ${1 - dStretch * 0.4})`;
    };
    gsap.ticker.add(tick);

    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerover", onOver, { passive: true });
    document.addEventListener("pointerout", onOut, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeaveWindow);
    window.addEventListener("blur", onLeaveWindow);
    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("pointerup", onUp, { passive: true });
    window.addEventListener("click", onClick, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      gsap.ticker.remove(tick);
      timers.forEach(clearTimeout);
      unsub();
      html.classList.remove("has-cursor");
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerover", onOver);
      document.removeEventListener("pointerout", onOut);
      document.documentElement.removeEventListener("pointerleave", onLeaveWindow);
      window.removeEventListener("blur", onLeaveWindow);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("click", onClick);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  const springy = "duration-[650ms] ease-[cubic-bezier(0.34,1.56,0.64,1)]";
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[160] hidden [@media(hover:hover)_and_(pointer:fine)]:block">
      <div ref={ripples} className="absolute inset-0" />
      {/* The ring: a zero-size anchor moved by transforms; its face is centred on it. */}
      <div ref={ring} data-cursor-disc="" data-mode="default" className="group/c invisible absolute top-0 left-0 size-0 opacity-0 will-change-transform">
        <div ref={body} className="absolute top-0 left-0">
          <div
            ref={face}
            data-cursor-face=""
            className={[
              "absolute top-0 left-0 flex size-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-accent/80 shadow-[0_0_0_1px_var(--color-paper),0_0_14px_var(--accent-haze)]",
              `transition-[width,height,background-color,border-color,opacity] ${springy}`,
              "group-data-[mode=link]/c:size-[var(--stick,3.6rem)] group-data-[mode=link]/c:border-accent group-data-[mode=link]/c:bg-accent/10",
              "group-data-[mode=play]/c:size-[clamp(80px,6vw,90px)] group-data-[mode=play]/c:border-accent group-data-[mode=play]/c:bg-accent group-data-[mode=play]/c:shadow-[0_10px_40px_-6px_var(--accent-glow)]",
              "group-data-[mode=drag]/c:size-[clamp(76px,5.6vw,86px)] group-data-[mode=drag]/c:border-accent group-data-[mode=drag]/c:bg-accent",
              "group-data-[mode=close]/c:size-20 group-data-[mode=close]/c:border-accent group-data-[mode=close]/c:bg-accent",
              "group-data-[mode=hidden]/c:size-0 group-data-[mode=hidden]/c:opacity-0",
            ].join(" ")}
          >
            <div ref={icon} className="flex size-full items-center justify-center">
              {/* Play triangle, optically centred (nudged right). */}
              <svg
                viewBox="0 0 24 24"
                className={`ml-[7%] size-[34%] scale-0 -rotate-90 fill-night transition-transform ${springy} group-data-[mode=play]/c:scale-100 group-data-[mode=play]/c:rotate-0`}
              >
                <path d="M6 3.8v16.4c0 .8.9 1.3 1.6.9l13-8.2c.6-.4.6-1.4 0-1.8l-13-8.2C6.9 2.5 6 3 6 3.8z" />
              </svg>
              <span
                ref={label}
                className="eyebrow absolute scale-50 text-[0.62rem] font-semibold text-night opacity-0 transition duration-300 group-data-[mode=close]/c:scale-100 group-data-[mode=close]/c:opacity-100 group-data-[mode=drag]/c:scale-100 group-data-[mode=drag]/c:opacity-100"
              />
            </div>
          </div>
        </div>
      </div>
      <div ref={dot} data-mode="default" className="group/d invisible absolute top-0 left-0 opacity-0 will-change-transform">
        {/* (the variant hides this wrapper; the press animates the core inside it) */}
        <div className="absolute -top-1 -left-1 size-2 transition-[scale,opacity] duration-300 group-data-[mode=close]/d:scale-0 group-data-[mode=close]/d:opacity-0 group-data-[mode=drag]/d:scale-0 group-data-[mode=drag]/d:opacity-0 group-data-[mode=hidden]/d:scale-0 group-data-[mode=hidden]/d:opacity-0 group-data-[mode=play]/d:scale-0 group-data-[mode=play]/d:opacity-0">
          <div data-dot-core className="size-full rounded-full bg-accent-hover shadow-[0_0_0_1px_var(--color-paper),0_0_12px_var(--accent-glow)]" />
        </div>
      </div>
    </div>
  );
}
