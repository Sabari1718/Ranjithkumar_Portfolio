"use client";

import Image from "next/image";
import { useRef } from "react";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { lines } from "@/lib/content-fields";
import { picture } from "@/lib/pictures";
import { gsap, useGSAP, MQ } from "@/lib/gsap";
import { ui } from "@/lib/store";
import { NavLink } from "@/components/layout/NavLink";
import { Magnetic } from "@/components/animations/Magnetic";
import { SplitReveal } from "@/components/animations/SplitReveal";
import { useContent } from "@/components/ContentProvider";
import { usePortrait } from "@/components/usePortrait";
import { FloatingArtwork } from "./FloatingArtwork";

/**
 * The portfolio's opening: the name across the full width, the portrait standing between
 * its two lines. The portrait turns towards the pointer while the lines slide apart
 * against it, and the scroll carries them off in opposite directions.
 *
 * The data-hero-* layers are the ones ProjectTransition moves between here and /work.
 */
export function PortfolioHero() {
  const content = useContent();
  const hero = content.hero?.[0] ?? {};
  const portrait = usePortrait("hero");
  const artwork = lines(hero.artwork).flatMap((src) => picture(content, src) ?? []);
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const el = root.current;
      if (!el) return;
      const mm = gsap.matchMedia();
      mm.add(MQ.motion, () => {
        gsap
          .timeline({ scrollTrigger: { trigger: el, start: "top top", end: "bottom top", scrub: true }, defaults: { ease: "none" } })
          .to("[data-drift-first]", { xPercent: -12 }, 0)
          .to("[data-drift-last]", { xPercent: 12 }, 0)
          .to("[data-drift-portrait]", { yPercent: 14, scale: 0.92 }, 0);

        // the portrait steps out of the depth once the page is free to move
        const enter = gsap.from("[data-portrait-enter]", { z: -700, yPercent: 14, rotationY: -24, opacity: 0, transformPerspective: 1000, duration: 1.6, ease: "expo.out", delay: 0.25, paused: true });
        const play = () => {
          if (ui.get().introDone && !ui.get().transitioning && enter.paused() && enter.progress() === 0) enter.play();
        };
        play();
        return ui.subscribe(play);
      });
      mm.add(`${MQ.motion} and ${MQ.fine}`, () => {
        const q = { duration: 1.1, ease: "power3" };
        const ry = gsap.quickTo("[data-turn]", "rotationY", q);
        const rx = gsap.quickTo("[data-turn]", "rotationX", q);
        const px = gsap.quickTo("[data-turn]", "x", q);
        const ax = gsap.quickTo("[data-slide-first]", "x", q);
        const bx = gsap.quickTo("[data-slide-last]", "x", q);
        const onMove = (e: PointerEvent) => {
          if (e.pointerType !== "mouse" || window.scrollY > window.innerHeight) return;
          const x = (e.clientX / window.innerWidth) * 2 - 1;
          const y = (e.clientY / window.innerHeight) * 2 - 1;
          ry(x * 10);
          rx(-y * 7);
          px(x * 14);
          ax(-x * 22);
          bx(x * 22);
        };
        window.addEventListener("pointermove", onMove, { passive: true });
        return () => window.removeEventListener("pointermove", onMove);
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <section ref={root} data-hero aria-labelledby="portfolio-title" className="relative isolate min-h-[100svh] overflow-hidden bg-paper">
      <div data-hero-lights aria-hidden="true" className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_46%_52%_at_28%_56%,var(--color-surface-raised),transparent_74%)]" />
      {artwork.length > 0 && <FloatingArtwork images={artwork} />}
      <div data-hero-camera className="flex min-h-[100svh] flex-col justify-between gap-8 px-gutter pt-[calc(var(--nav-h)+2svh)] pb-[clamp(1.5rem,5svh,3rem)]">
        <div className="relative">
          <h1 id="portfolio-title" className="portfolio-heading text-[min(23vw,34svh)] leading-[1] text-snow lg:text-[min(20vw,34svh)]">
            <span data-think className="block">
              <span data-drift-first className="block">
                <span data-slide-first className="block">
                  <SplitReveal as="span" by="chars" hold onScroll={false} className="block">{hero.firstName}</SplitReveal>
                </span>
              </span>
            </span>{" "}
            {hero.lastName && (
              <span data-creatively className="block text-right text-accent">
                <span data-drift-last className="block">
                  <span data-slide-last className="block">
                    <SplitReveal as="span" by="chars" hold onScroll={false} delay={0.12} className="block pr-[0.06em]">{hero.lastName}</SplitReveal>
                  </span>
                </span>
              </span>
            )}
          </h1>

          {portrait && (
            <div data-hero-portrait className="relative mx-auto -mt-[5vw] w-[min(62vw,40svh)] [perspective:1000px] lg:absolute lg:top-[42%] lg:left-[7%] lg:mt-0 lg:w-[min(24vw,42svh)]">
              <div data-drift-portrait>
                <div data-portrait-enter>
                  <div data-turn className="will-change-transform">
                    <div className="portrait-float relative aspect-[4/5] [mask-image:linear-gradient(#000_72%,transparent_98%)]">
                      <Image src={portrait.src} unoptimized={portrait.unoptimized} style={portrait.style} alt={portrait.alt || `${hero.firstName} ${hero.lastName}`.trim()} fill loading="eager" fetchPriority="high" sizes="(min-width: 768px) 26vw, 60vw" className="object-contain object-bottom grayscale" />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="relative flex flex-col gap-6 md:flex-row md:items-end md:justify-between lg:ml-auto lg:w-[62%]">
          <div data-hero-support>
            <SplitReveal as="p" hold onScroll={false} delay={0.3} className="font-display text-[clamp(1.05rem,1.5vw,1.4rem)] font-semibold tracking-[-0.02em]">
              {hero.role}
            </SplitReveal>
            <SplitReveal as="p" hold onScroll={false} delay={0.4} className="mt-2 max-w-sm leading-relaxed text-muted">
              {hero.tagline}
            </SplitReveal>
          </div>
          <div data-hero-play className="flex shrink-0 gap-3">
            {hero.workLabel && (
              <Magnetic>
                <NavLink href="/home#work" className="inline-flex items-center gap-3 rounded-full bg-accent px-6 py-3.5 text-sm font-semibold text-night transition-colors hover:bg-accent-hover">
                  {hero.workLabel} <ArrowUpRight size={17} aria-hidden="true" />
                </NavLink>
              </Magnetic>
            )}
            {hero.contactLabel && (
              <Magnetic>
                <NavLink href="/home#contact" className="inline-flex items-center gap-3 rounded-full border border-snow/25 px-6 py-3.5 text-sm font-medium transition-colors hover:border-accent hover:text-accent">
                  {hero.contactLabel} <ArrowDownRight size={17} aria-hidden="true" />
                </NavLink>
              </Magnetic>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
