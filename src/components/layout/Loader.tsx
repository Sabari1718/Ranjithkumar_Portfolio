"use client";

import { useEffect, useRef } from "react";
import { gsap } from "@/lib/gsap";
import { ui } from "@/lib/store";
import { loadTasks } from "@/lib/loader";
import { lockScroll } from "@/lib/scroll";
import { NameLetters, nameClass } from "@/components/sections/HeroName";

/**
 * The opening, on one timeline while the first screen loads: RK is drawn and fills, gives
 * way to the name letter by letter, then the screen splits along its middle and the two
 * halves carry the cut name away from the hero. The seam doubles as the progress line.
 */
export function Loader() {
  const root = useRef<HTMLDivElement>(null);
  const seam = useRef<HTMLSpanElement>(null);
  const count = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = root.current;
    const html = document.documentElement;
    if (!el || html.dataset.intro === "seen") {
      ui.set({ introDone: true });
      return;
    }

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    lockScroll(true);
    let alive = true;
    let raf = 0;
    let shown = 0;
    let exiting = false;
    let last = performance.now();
    const startedAt = performance.now();

    loadTasks.track("fonts", document.fonts?.ready ?? Promise.resolve(), 1);
    if (document.readyState !== "complete") {
      loadTasks.track("page", new Promise((r) => window.addEventListener("load", r, { once: true })), 2, 5000);
    }

    // both halves hold the same artwork, so every layer is animated in pairs
    const halves = [...el.querySelectorAll<HTMLElement>("[data-half]")];
    const intro = gsap.timeline();
    let exit: gsap.core.Timeline | gsap.core.Tween | undefined;
    if (!reduce) {
      for (const half of halves) {
        const q = gsap.utils.selector(half);
        intro.add(
          gsap
            .timeline()
            .set(q("[data-name]"), { visibility: "visible" })
            .fromTo(q("[data-mono]"), { rotationY: -38, z: -320, transformPerspective: 900 }, { rotationY: 0, z: 0, duration: 1.1, ease: "expo.out" }, 0)
            .fromTo(q("[data-mono-letter]"), { strokeDashoffset: 400 }, { strokeDashoffset: 0, duration: 0.85, stagger: 0.1, ease: "power2.inOut" }, 0)
            .to(q("[data-mono-letter]"), { fillOpacity: 1, duration: 0.3, ease: "none" }, 0.6)
            .fromTo(q("[data-mono-dot]"), { scale: 0, opacity: 0, transformOrigin: "50% 50%" }, { scale: 1, opacity: 1, duration: 0.5, ease: "back.out(2.5)" }, 0.7)
            .to(q("[data-mono]"), { z: 520, opacity: 0, duration: 0.45, ease: "power3.in" }, 1.1)
            .from(q("[data-char]"), { yPercent: 115, rotationX: -80, duration: 0.95, stagger: { each: 0.035, from: "center" }, ease: "expo.out" }, 1.4),
          0,
        );
      }
    }

    const done = () => {
      lockScroll(false);
      el.style.display = "none";
    };

    const finish = () => {
      exiting = true;
      try {
        sessionStorage.setItem("rk:intro", "1");
      } catch {}
      if (reduce) {
        ui.set({ introDone: true });
        exit = gsap.to(el, { autoAlpha: 0, duration: reduce ? 0.4 : 0.8, onComplete: done });
        return;
      }

      exit = gsap
        .timeline({ defaults: { ease: "cine" }, onComplete: done })
        .to(el.querySelectorAll("[data-fade]"), { autoAlpha: 0, duration: 0.3, ease: "power2.out" }, 0)
        .to(halves[0], { yPercent: -52, duration: 1.05 }, 0.1)
        .to(halves[1], { yPercent: 52, duration: 1.05 }, 0.1)
        .add(() => ui.set({ introDone: true }), 0.3);
    };

    const tick = () => {
      if (!alive) return;
      const target = loadTasks.progress();
      // The counter eases towards the real progress, never ahead of it, never back. The
      // easing runs on time, not frames, so a slow device is not held up by its frame rate.
      const now = performance.now();
      const dt = Math.min(0.25, (now - last) / 1000);
      last = now;
      if (target > shown) {
        shown += (target - shown) * (1 - Math.exp(-dt * 9));
        if (target - shown < 0.004) shown = target;
      }
      const pct = Math.round(shown * 100);
      if (count.current) count.current.textContent = String(pct).padStart(3, "0");
      if (seam.current) seam.current.style.transform = `scaleX(${shown})`;
      el.setAttribute("aria-valuenow", String(pct));
      const registered = performance.now() - startedAt > 150;
      if (!exiting && registered && loadTasks.settled() && shown >= 1) {
        if (intro.isActive()) intro.eventCallback("onComplete", finish);
        else finish();
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      intro.revert(); // Strict Mode re-runs this effect in development
      exit?.revert();
      lockScroll(false);
    };
  }, []);

  return (
    <div
      ref={root}
      data-loader
      role="progressbar"
      aria-label="Loading portfolio"
      aria-valuemin={0}
      aria-valuemax={100}
      className="fixed inset-0 z-[150] text-snow"
    >
      {["inset(0 0 50% 0)", "inset(50% 0 0 0)"].map((clipPath) => (
        <div key={clipPath} data-half aria-hidden="true" className="absolute inset-0 flex items-center justify-center bg-paper will-change-transform" style={{ clipPath }}>
          <svg data-mono viewBox="0 0 170 90" className="absolute w-[clamp(11rem,22vw,20rem)] overflow-visible font-display motion-reduce:hidden">
            {["R", "K"].map((c, i) => (
              <text key={c} data-mono-letter x={i ? 72 : 2} y="80" fontSize="100" fontWeight="800" fill="var(--color-snow)" fillOpacity="0" stroke="var(--color-snow)" strokeWidth="1" strokeDasharray="400" strokeDashoffset="400">
                {c}
              </text>
            ))}
            <rect data-mono-dot opacity="0" x="150" y="64" width="16" height="16" fill="var(--color-accent)" />
          </svg>
          <p data-name className={`${nameClass} text-[clamp(2.6rem,14vw,6rem)] motion-safe:invisible md:text-[8.6vw]`}>
            <NameLetters />
          </p>
        </div>
      ))}
      <span aria-hidden="true" data-fade className="absolute inset-x-0 top-1/2 h-px bg-line">
        <span ref={seam} className="block h-px origin-left bg-accent [transform:scaleX(0)]" />
      </span>
      <div data-fade className="absolute right-[var(--gutter)] bottom-6 font-display md:bottom-10">
        <span ref={count} className="text-[clamp(2.5rem,6vw,4.5rem)] leading-none font-extrabold tracking-[-0.05em] tabular-nums">000</span>
      </div>
    </div>
  );
}
