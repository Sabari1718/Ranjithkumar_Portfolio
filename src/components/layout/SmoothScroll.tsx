"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import Lenis from "lenis";
import { gsap, ScrollTrigger, queueRefresh } from "@/lib/gsap";
import { getLenis, setLenis } from "@/lib/scroll";
import { velocity } from "@/lib/velocity";

/**
 * Lenis smooth scrolling, driven by the GSAP ticker so ScrollTrigger stays in sync.
 * Disabled for reduced motion and on touch devices, which keep native scrolling.
 */
export function SmoothScroll() {
  const pathname = usePathname();

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const touch = window.matchMedia("(hover: none), (pointer: coarse)").matches;
    // Velocity eases back to rest every frame; without Lenis it comes from native scroll.
    const decay = () => velocity.decay();
    gsap.ticker.add(decay);
    if (reduce || touch) {
      const onNative = () => velocity.fromNative();
      if (!reduce) window.addEventListener("scroll", onNative, { passive: true });
      return () => {
        gsap.ticker.remove(decay);
        window.removeEventListener("scroll", onNative);
      };
    }

    const lenis = new Lenis({
      lerp: 0.09,
      wheelMultiplier: 0.95,
      smoothWheel: true,
      autoRaf: false,
      anchors: false,
    });
    setLenis(lenis);

    const onScroll = (l: Lenis) => {
      velocity.set(l.velocity);
      ScrollTrigger.update();
    };
    lenis.on("scroll", onScroll);
    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(tick);
      gsap.ticker.remove(decay);
      lenis.off("scroll", onScroll);
      lenis.destroy();
      setLenis(null);
    };
  }, []);

  // After a route change the document height changes: let Lenis and ScrollTrigger
  // re-measure, and honour a #hash target once the new page has rendered.
  useEffect(() => {
    const lenis = getLenis();
    lenis?.resize();
    queueRefresh();
    const hash = window.location.hash;
    if (!hash || hash === "#") return;
    const align = () => {
      const scope = pathname === "/home" ? document.querySelector("[data-portfolio-home]") : document;
      const id = CSS.escape(hash.slice(1));
      const el = scope && [...scope.querySelectorAll<HTMLElement>(`#${id}`)].find((target) => target.getClientRects().length > 0);
      if (!el) return;
      const smooth = getLenis();
      smooth?.resize();
      if (smooth) smooth.scrollTo(el, { immediate: true, force: true });
      else el.scrollIntoView({ behavior: "instant" as ScrollBehavior });
      ScrollTrigger.update();
    };
    // On a cold load the page hydrates after this component, and its pinned sections then
    // add height above the target: align again on each re-measure, until the visitor
    // scrolls or the page has had time to settle.
    const inputs = ["wheel", "touchstart", "pointerdown", "keydown"] as const;
    const stop = () => {
      ScrollTrigger.removeEventListener("refresh", align);
      inputs.forEach((type) => window.removeEventListener(type, stop));
    };
    ScrollTrigger.addEventListener("refresh", align);
    inputs.forEach((type) => window.addEventListener(type, stop, { passive: true }));
    const first = window.setTimeout(align, 60);
    const settled = window.setTimeout(stop, 4000);
    return () => {
      window.clearTimeout(first);
      window.clearTimeout(settled);
      stop();
    };
  }, [pathname]);

  return null;
}
