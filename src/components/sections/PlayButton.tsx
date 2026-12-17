"use client";

import Link from "next/link";
import { useRef } from "react";
import { gsap, useGSAP, MQ } from "@/lib/gsap";

/** Magnetic entry link with a spring on hover. */
export function PlayButton({ label }: { label: string }) {
  const root = useRef<HTMLDivElement>(null);
  const link = useRef<HTMLAnchorElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(`${MQ.motion} and ${MQ.fine}`, () => {
        const a = link.current;
        if (!a) return;
        const disc = a.querySelector("[data-play-disc]")!;
        const icon = a.querySelector("[data-play-icon]")!;
        const dx = gsap.quickTo(disc, "x", { duration: 0.9, ease: "elastic.out(1, 0.45)" });
        const dy = gsap.quickTo(disc, "y", { duration: 0.9, ease: "elastic.out(1, 0.45)" });
        const ix = gsap.quickTo(icon, "x", { duration: 0.7, ease: "power3" });
        const iy = gsap.quickTo(icon, "y", { duration: 0.7, ease: "power3" });
        let inside = false;
        const onMove = (e: PointerEvent) => {
          if (e.pointerType !== "mouse") return;
          const r = a.getBoundingClientRect();
          const cx = r.left + r.width / 2;
          const cy = r.top + r.height / 2;
          const ox = e.clientX - cx;
          const oy = e.clientY - cy;
          const reach = r.width * 1.9;
          const near = Math.hypot(ox, oy) < reach;
          if (near) {
            dx(ox * 0.32);
            dy(oy * 0.32);
            ix(ox * 0.5);
            iy(oy * 0.5);
          } else if (inside) {
            dx(0);
            dy(0);
            ix(0);
            iy(0);
          }
          if (near !== inside) {
            inside = near;
            gsap.to(disc, { scale: near ? 1.12 : 1, duration: 0.9, ease: "elastic.out(1, 0.4)", overwrite: "auto" });
          }
        };
        window.addEventListener("pointermove", onMove, { passive: true });
        return () => window.removeEventListener("pointermove", onMove);
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  // The press: compress, ripple, and tell the page transition where to open from.
  // The link itself navigates as usual.
  const press = () => {
    const a = link.current;
    if (!a) return;
    const r = a.getBoundingClientRect();
    const html = document.documentElement.style;
    html.setProperty("--play-x", `${r.left + r.width / 2}px`);
    html.setProperty("--play-y", `${r.top + r.height / 2}px`);
    if (window.matchMedia(MQ.reduce).matches) return;
    gsap.fromTo(a, { scale: 0.84 }, { scale: 1, duration: 0.9, ease: "elastic.out(1, 0.4)", overwrite: true });
    gsap.fromTo(a.querySelectorAll("[data-play-ripple]"), { scale: 1, opacity: 0.9 }, { scale: 3.4, opacity: 0, duration: 1.1, stagger: 0.12, ease: "power3.out", overwrite: true });
  };

  return (
    <div ref={root} className="flex flex-col items-center">
      <Link
        ref={link}
        href="/home"
        transitionTypes={["play"]}
        onClick={press}
        data-cursor="link"
        data-cursor-stick=""
        aria-label={label}
        className="group relative block size-[clamp(70px,8.6svh,84px)] rounded-full outline-offset-[10px]"
      >
        {/* breathing halo */}
        <span aria-hidden="true" className="play-breathe absolute inset-0 rounded-full bg-accent/25" />
        {[0, 1].map((i) => (
          <span key={i} data-play-ripple aria-hidden="true" className="absolute inset-0 rounded-full border border-accent opacity-0" />
        ))}
        {/* the outline: drawn in by the hero intro, then turns slowly */}
        <svg aria-hidden="true" viewBox="0 0 100 100" className="absolute -inset-[13px] size-[calc(100%+26px)] -rotate-90 overflow-visible">
          <circle data-play-draw cx="50" cy="50" r="49" pathLength="1" fill="none" stroke="var(--color-accent)" strokeWidth="0.9" strokeOpacity="0.85" />
        </svg>
        <svg aria-hidden="true" viewBox="0 0 100 100" className="spin-slow absolute -inset-[22px] size-[calc(100%+44px)] overflow-visible">
          <circle cx="50" cy="50" r="49" fill="none" stroke="var(--color-accent)" strokeWidth="0.6" strokeOpacity="0.4" strokeDasharray="1.2 5.5" />
        </svg>
        <span
          data-play-disc
          aria-hidden="true"
          className="absolute inset-0 rounded-full bg-accent transition-colors duration-500 group-hover:bg-accent-hover"
        />
        <span data-play-icon aria-hidden="true" className="absolute inset-0 flex items-center justify-center">
          <svg viewBox="0 0 24 24" className="ml-[8%] size-[34%] fill-night transition-transform duration-500 ease-[var(--ease-settle)] group-hover:scale-110 group-active:scale-90">
            <path d="M6 3.8v16.4c0 .8.9 1.3 1.6.9l13-8.2c.6-.4.6-1.4 0-1.8l-13-8.2C6.9 2.5 6 3 6 3.8z" />
          </svg>
        </span>
        <span data-play-label aria-hidden="true" className="eyebrow absolute top-full left-1/2 mt-[clamp(1rem,2.6svh,1.6rem)] block -translate-x-1/2 overflow-hidden whitespace-nowrap text-[0.66rem] tracking-[0.3em] text-snow/80">
          <span className="block">{label}</span>
        </span>
      </Link>
    </div>
  );
}
