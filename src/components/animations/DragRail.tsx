"use client";

import { Children, useEffect, useRef, type ReactNode } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { gsap } from "@/lib/gsap";

/**
 * A horizontal rail of artwork. It is a native scroller (touch, trackpads, keyboard
 * focus and screen readers work as usual); with a mouse it can also be thrown: drag
 * and let go, and it glides on with inertia. While it moves, each item turns on its
 * vertical axis by its distance from the centre (a shallow coverflow) and leans with
 * the speed. A click that ends a drag does not open anything.
 */
export function DragRail({
  id,
  label,
  children,
  itemClassName = "",
  depth = 1,
  className = "",
  controls = true,
  centered = false,
}: {
  /** Remembered when a project opens, restored on the way back. */
  id: string;
  label: string;
  children: ReactNode;
  itemClassName?: string;
  /** Strength of the coverflow turn (0 = flat). */
  depth?: number;
  className?: string;
  controls?: boolean;
  centered?: boolean;
}) {
  const rail = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLSpanElement>(null);
  const prev = useRef<HTMLButtonElement>(null);
  const next = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const el = rail.current!;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const items = [...el.querySelectorAll<HTMLElement>(":scope > [data-rail-item]")];
    const tilts = items.map((i) => i.firstElementChild as HTMLElement);
    let drag: { x: number; left: number; t: number; v: number; moved: boolean; id: number } | null = null;
    let suppress = false;
    let glide: gsap.core.Tween | null = null;
    let lastLeft = el.scrollLeft;
    let skew = 0;
    let visible = false;

    const max = () => el.scrollWidth - el.clientWidth;
    const update = () => {
      const left = el.scrollLeft;
      const m = max();
      if (bar.current) bar.current.style.transform = `scaleX(${m > 0 ? Math.max(0.04, left / m) : 1})`;
      if (prev.current) prev.current.disabled = left <= 2;
      if (next.current) next.current.disabled = left >= m - 2;
    };

    const tick = () => {
      if (!visible) return;
      const left = el.scrollLeft;
      const v = left - lastLeft;
      lastLeft = left;
      skew += (gsap.utils.clamp(-8, 8, v * 0.35) - skew) * 0.12;
      if (reduce || depth === 0) return;
      const r = el.getBoundingClientRect();
      const centre = r.left + r.width / 2;
      for (let i = 0; i < items.length; i++) {
        const b = items[i].getBoundingClientRect();
        const off = gsap.utils.clamp(-1.4, 1.4, (b.left + b.width / 2 - centre) / (r.width / 2));
        tilts[i].style.transform = `rotateY(${(-off * 14 * depth).toFixed(2)}deg) translateZ(${(-Math.abs(off) * 70 * depth).toFixed(1)}px) skewX(${(-skew).toFixed(2)}deg)`;
      }
    };

    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting), { rootMargin: "100px" });
    io.observe(el);
    gsap.ticker.add(tick);

    const onDown = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      glide?.kill();
      drag = { x: e.clientX, left: el.scrollLeft, t: performance.now(), v: 0, moved: false, id: e.pointerId };
    };
    const onMove = (e: PointerEvent) => {
      if (!drag) return;
      const dx = e.clientX - drag.x;
      if (!drag.moved && Math.abs(dx) > 6) {
        drag.moved = true;
        el.setPointerCapture(drag.id);
        el.dataset.dragging = "";
      }
      if (!drag.moved) return;
      const now = performance.now();
      const target = drag.left - dx;
      const dt = Math.max(1, now - drag.t);
      drag.v = gsap.utils.interpolate(drag.v, (el.scrollLeft - target) / dt, 0.5); // px/ms
      drag.t = now;
      el.scrollLeft = target;
    };
    const onUp = () => {
      if (!drag) return;
      const { moved, v, id } = drag;
      const left = el.scrollLeft;
      drag = null;
      delete el.dataset.dragging;
      if (el.hasPointerCapture(id)) el.releasePointerCapture(id);
      if (!moved) return;
      suppress = true;
      window.setTimeout(() => (suppress = false), 0);
      if (centered) {
        const step = (items[1]?.offsetLeft ?? 0) - (items[0]?.offsetLeft ?? 0);
        if (step > 0) el.scrollTo({ left: Math.round(left / step) * step, behavior: reduce ? "instant" : "smooth" });
        return;
      }
      if (reduce) return;
      // throw: carry on in the direction of travel, slowing down
      const to = gsap.utils.clamp(0, max(), el.scrollLeft - v * 380);
      glide = gsap.to(el, { scrollLeft: to, duration: 1.1, ease: "power3.out" });
    };
    const onClick = (e: MouseEvent) => {
      if (!suppress) return;
      e.preventDefault();
      e.stopPropagation();
      suppress = false;
    };
    const onWheel = () => glide?.kill();

    update();
    el.addEventListener("scroll", update, { passive: true });
    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointercancel", onUp);
    el.addEventListener("click", onClick, true);
    el.addEventListener("wheel", onWheel, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      glide?.kill();
      io.disconnect();
      gsap.ticker.remove(tick);
      el.removeEventListener("scroll", update);
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("pointercancel", onUp);
      el.removeEventListener("click", onClick, true);
      el.removeEventListener("wheel", onWheel);
      window.removeEventListener("resize", update);
    };
  }, [centered, depth]);

  const page = (dir: number) => {
    const el = rail.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (centered) {
      const [first, second] = el.querySelectorAll<HTMLElement>("[data-rail-item]");
      const step = first && second ? second.offsetLeft - first.offsetLeft : 0;
      if (step > 0) el.scrollTo({ left: (Math.round(el.scrollLeft / step) + dir) * step, behavior: reduce ? "instant" : "smooth" });
      return;
    }
    const to = gsap.utils.clamp(0, el.scrollWidth - el.clientWidth, el.scrollLeft + dir * el.clientWidth * 0.75);
    gsap.to(el, { scrollLeft: to, duration: reduce ? 0 : 1, ease: "cine" });
  };

  return (
    <div className={className}>
      <div
        ref={rail}
        data-rail={id}
        role="group"
        aria-label={label}
        data-cursor="drag"
        data-lenis-prevent-horizontal
        className={`no-scrollbar flex cursor-grab touch-pan-x touch-pan-y gap-[clamp(14px,2vw,28px)] overflow-x-auto overscroll-x-contain pt-8 pb-14 select-none data-[dragging]:cursor-grabbing [&[data-dragging]_*]:pointer-events-none ${centered ? "relative snap-x snap-mandatory px-[calc((100%_-_var(--rail-card-width))/2)] data-[dragging]:snap-none" : "px-gutter"}`}
      >
        {Children.toArray(children).map((child, i) => (
          <div key={i} data-rail-item className={`shrink-0 [perspective:1200px] ${centered ? "w-[var(--rail-card-width)] snap-center" : ""} ${itemClassName}`}>
            <div className="h-full will-change-transform">{child}</div>
          </div>
        ))}
        {/* trailing space so the last item can reach the gutter */}
        {!centered && <div aria-hidden="true" className="w-px shrink-0" />}
      </div>
      {controls && (
        <div className={`-mt-4 flex items-center gap-5 px-gutter ${centered ? "flex-col-reverse" : ""}`}>
          <span className={`relative block h-px overflow-hidden bg-line ${centered ? "w-full max-w-56" : "flex-1"}`} aria-hidden="true">
            <span ref={bar} className="absolute inset-0 origin-left bg-accent [transform:scaleX(0.04)]" />
          </span>
          <div className={`flex gap-2 ${centered ? "rounded-full border border-accent/30 bg-surface p-1.5" : ""}`}>
            {[
              { ref: prev, dir: -1, Icon: ArrowLeft, text: "Previous" },
              { ref: next, dir: 1, Icon: ArrowRight, text: "Next" },
            ].map(({ ref, dir, Icon, text }) => (
              <button
                key={text}
                ref={ref}
                type="button"
                onClick={() => page(dir)}
                aria-label={`${text} — ${label}`}
                data-cursor="hover"
                className={`group flex size-11 items-center justify-center overflow-hidden rounded-full border border-line transition-colors duration-300 hover:border-accent hover:bg-accent hover:text-night disabled:pointer-events-none disabled:opacity-30 ${centered && dir === 1 ? "bg-accent text-night" : ""}`}
              >
                <Icon className="size-4 transition-transform duration-500 ease-[var(--ease-settle)] group-hover:scale-110" strokeWidth={1.75} />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
