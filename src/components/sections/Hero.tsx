"use client";

import Image, { getImageProps } from "next/image";
import { useEffect, useRef } from "react";
import { useGesture } from "@use-gesture/react";
import { picture, isExternal } from "@/lib/pictures";
import { projectList } from "@/lib/project-list";
import { gsap, useGSAP, MQ, SplitText, queueRefresh } from "@/lib/gsap";
import { ui, useStore } from "@/lib/store";
import { loadTasks } from "@/lib/loader";
import { useFinePointer, useReducedMotion } from "@/hooks";
import { HeroAtmosphere } from "@/components/effects/HeroAtmosphere";
import { useContent } from "@/components/ContentProvider";
import { usePortrait } from "@/components/usePortrait";
import { PlayButton } from "./PlayButton";

/** Type size: CREATIVELY fills the width without clipping; short screens cap it by height. */
const typeSize = "text-[min(15.2vw,24svh)]";

/**
 * The hero: slate, one light that follows the pointer (HeroAtmosphere), THINK / CREATIVELY in oversized type behind
 * the original portrait, and the lime Play button below it.
 *
 * Each kind of motion has its own wrapper, so they never fight:
 * - [data-scroll-*]: the scroll-out timeline;
 * - [data-think], [data-creatively], [data-hero-portrait], [data-hero-play],
 *   [data-hero-support], [data-hero-lights]: the opening timeline here, and the
 *   Play → Work transition (ProjectTransition);
 * - [data-mouse-*]: the pointer, on a damped spring.
 */
export function Hero() {
  const content = useContent();
  const opening = content.opening?.[0] ?? {};
  const background = picture(content, opening.background);
  const portrait = usePortrait("opening");
  const disciplines = [...new Set(projectList(content).map((p) => p.category))];
  const root = useRef<HTMLElement>(null);
  const introDone = useStore(ui, (s) => s.introDone, false);
  const fine = useFinePointer();
  const reduce = useReducedMotion();
  const pointer = useRef({ x: 0, y: 0 });

  // One optimised file serves both the portrait and its lime rim-light silhouette.
  // (srcSet dropped: the mask can only use one URL, and 640px is sharp at 2x)
  const img = portrait
    ? { ...getImageProps({ src: portrait.src, unoptimized: portrait.unoptimized, alt: "", width: 320, height: 320, sizes: "320px" }).props, srcSet: undefined }
    : null;

  // The portrait is part of the first screen: the loader waits for it to decode.
  useEffect(() => {
    const el = root.current?.querySelector<HTMLImageElement>("[data-portrait-img]");
    if (el) loadTasks.track("portrait", el.decode().catch(() => undefined), 1);
  }, []);

  // Pointer → normalised target (-1..1); leaving the hero returns everything to rest.
  useGesture(
    {
      onMove: ({ xy: [x, y], event }) => {
        const type = (event as PointerEvent).pointerType;
        if (type && type !== "mouse") return;
        const r = root.current?.getBoundingClientRect();
        if (!r) return;
        pointer.current.x = gsap.utils.clamp(-1, 1, ((x - r.left) / r.width) * 2 - 1);
        pointer.current.y = gsap.utils.clamp(-1, 1, ((y - r.top) / Math.min(r.height, window.innerHeight)) * 2 - 1);
      },
      onHover: ({ hovering }) => {
        if (!hovering) pointer.current.x = pointer.current.y = 0;
      },
    },
    { target: root, enabled: fine && !reduce, eventOptions: { passive: true } },
  );

  // The damped follow: the portrait turns towards the pointer and drifts with it, the
  // type drifts the other way, the light shifts. Runs only while the hero is on screen.
  useEffect(() => {
    const el = root.current;
    if (!el || !fine || reduce) return;
    const q = (s: string) => el.querySelector<HTMLElement>(s);
    const portraitEl = q("[data-mouse-portrait]");
    const rim = q("[data-mouse-rim]");
    const type = q("[data-mouse-type]");
    const cur = { x: 0, y: 0 };
    let visible = true;
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(el);
    const tick = (_t: number, deltaMs: number) => {
      if (!visible) return;
      const p = ui.get().transitioning ? { x: 0, y: 0 } : pointer.current;
      const k = 1 - Math.exp(-(deltaMs / 1000) * 4.2);
      const nx = cur.x + (p.x - cur.x) * k;
      const ny = cur.y + (p.y - cur.y) * k;
      if (Math.abs(nx - cur.x) < 0.0001 && Math.abs(ny - cur.y) < 0.0001) return;
      cur.x = nx;
      cur.y = ny;
      if (portraitEl) portraitEl.style.transform = `translate3d(${cur.x * 16}px, ${cur.y * 10}px, 0) rotateY(${cur.x * 11}deg) rotateX(${-cur.y * 9}deg)`;
      if (rim) rim.style.transform = `translate3d(${-cur.x * 7}px, ${-cur.y * 5 - 3}px, 0)`;
      if (type) type.style.transform = `translate3d(${-cur.x * 30}px, ${-cur.y * 14}px, 0)`;
    };
    gsap.ticker.add(tick);
    return () => {
      gsap.ticker.remove(tick);
      io.disconnect();
    };
  }, [fine, reduce]);

  // The opening: THINK is unmasked, CREATIVELY turns in letter by letter, the portrait
  // comes forward from the depth, the light rises, then the Play button, the
  // supporting text and the navigation.
  useGSAP(
    () => {
      const el = root.current;
      if (!introDone || !el) return;
      const reveal = () => {
        el.querySelectorAll<HTMLElement>("[data-hero-in]").forEach((n) => (n.dataset.shown = ""));
        ui.set({ heroSettled: true });
      };
      // Arriving through the reverse transition: the transition animates the layers.
      if (ui.get().transitioning) return reveal();

      const mm = gsap.matchMedia();
      mm.add(MQ.reduce, reveal);
      mm.add(MQ.motion, () => {
        el.querySelectorAll<HTMLElement>("[data-hero-in]").forEach((n) => (n.dataset.shown = ""));
        const creatively = el.querySelector<HTMLElement>("[data-creatively]");
        const split = creatively ? SplitText.create(creatively, { type: "chars" }) : null;
        const support = SplitText.create(el.querySelectorAll("[data-support-line]"), { type: "lines", mask: "lines" });
        const label = el.querySelector("[data-play-label] > span");

        const tl = gsap.timeline({ defaults: { ease: "cine" }, onComplete: () => ui.set({ heroSettled: true }) });
        tl.fromTo(
          "[data-think]",
          { clipPath: "inset(100% 0% 0% 0%)", yPercent: 42, letterSpacing: "0.04em" },
          { clipPath: "inset(0% 0% -10% 0%)", yPercent: 0, letterSpacing: "-0.045em", duration: 1.5 },
          0.15,
        );
        if (split)
          tl.from(
            split.chars,
            {
              rotationX: -100,
              yPercent: 55,
              z: -260,
              opacity: 0,
              transformPerspective: 900,
              transformOrigin: "50% 50% -0.35em",
              duration: 1.5,
              stagger: { each: 0.05, from: "center" },
              ease: "expo.out",
            },
            0.45,
          );
        tl.fromTo(
          "[data-hero-portrait]",
          { z: -900, scale: 0.75, opacity: 0, filter: "blur(16px)", transformPerspective: 1100 },
          { z: 0, scale: 1, opacity: 1, filter: "blur(0px)", duration: 2, ease: "expo.out", clearProps: "filter" },
          0.9,
        )
          .fromTo("[data-hero-lights]", { opacity: 0, scale: 0.82 }, { opacity: 1, scale: 1, duration: 2.4, ease: "power2.inOut" }, 1.05)
          .fromTo("[data-hero-play]", { scale: 0, rotation: -120, opacity: 0 }, { scale: 1, rotation: 0, opacity: 1, duration: 1.2, ease: "back.out(1.8)" }, 1.9)
          .fromTo("[data-play-draw]", { strokeDasharray: "1 1", strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1.3, ease: "power2.inOut" }, 2.0);
        if (label) tl.from(label, { yPercent: 110, duration: 0.9, ease: "settle" }, 2.25);
        tl.from(support.lines, { yPercent: 110, rotation: 2, transformOrigin: "0% 100%", duration: 1.1, stagger: 0.07, ease: "settle" }, 2.3)
          .add(() => ui.set({ heroSettled: true }), 2.5);
        return () => {
          split?.revert();
          support.revert();
        };
      });
      return () => mm.revert();
    },
    { scope: root, dependencies: [introDone] },
  );

  // Scrolling away: the two words part, the portrait rises and recedes, the light dims.
  useGSAP(
    () => {
      queueRefresh();
      const mm = gsap.matchMedia();
      mm.add(MQ.motion, () => {
        gsap
          .timeline({
            scrollTrigger: { trigger: root.current, start: "top top", end: "bottom top", scrub: true },
            defaults: { ease: "none" },
          })
          .to("[data-scroll-think]", { xPercent: -14 }, 0)
          .to("[data-scroll-creatively]", { xPercent: 14 }, 0)
          .to("[data-scroll-portrait]", { yPercent: -12, scale: 0.9 }, 0)
          .to("[data-scroll-ui]", { opacity: 0, y: -60 }, 0)
          .to("[data-scroll-lights]", { opacity: 0.25 }, 0);
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <section
      ref={root}
      id="top"
      data-hero
      aria-labelledby="hero-title"
      className="relative isolate h-[100svh] overflow-hidden bg-paper [--portrait-top:18svh] [--type-top:13svh] md:[--portrait-top:17svh] md:[--type-top:10svh]"
    >
      <h1 id="hero-title" className="sr-only">
        {opening.name}, {opening.role}. {opening.tagline}
      </h1>

      {/* the "camera": the Play → Work transition zooms it */}
      <div data-hero-camera className="absolute inset-0">
        {/* Ambient light */}
        <div data-scroll-lights aria-hidden="true" className="pointer-events-none absolute inset-0">
          <div data-hero-lights data-hero-in className="absolute inset-0">
            <HeroAtmosphere pointer={pointer} />
          </div>
        </div>

        {/* Over the light, whose canvas is opaque */}
        {background && (
          <div aria-hidden="true" className="pointer-events-none absolute inset-0">
            <Image src={background.src} unoptimized={isExternal(background.src)} alt="" fill sizes="100vw" loading="eager" className="object-cover opacity-30" />
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_20%,var(--color-paper)_92%)]" />
          </div>
        )}

        {/* THINK / CREATIVELY, behind the portrait */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-[var(--type-top)] select-none">
          <div data-mouse-type className={`display flex flex-col items-center text-center ${typeSize} leading-[0.84]`}>
            <div data-scroll-think>
              <p data-think data-hero-in className="text-snow">
                {opening.heading}
              </p>
            </div>
            <div data-scroll-creatively>
              <p data-creatively data-hero-in className="text-accent">
                {opening.accentHeading}
              </p>
            </div>
          </div>
        </div>

        {/* The portrait, the Play button below it */}
        <div className="absolute inset-x-0 top-[var(--portrait-top)] flex flex-col items-center">
          {img && (
            <div data-scroll-portrait>
              <div data-hero-portrait data-hero-in className="[perspective:900px]">
                <div className="portrait-float">
                <div data-mouse-portrait className="relative aspect-[3/4] w-[min(300px,31.5svh,64vw)] will-change-transform">
                  <div className="absolute inset-0 [mask-image:linear-gradient(to_bottom,#000_52%,transparent_92%)]">
                    {/* rim light: the silhouette in lime, behind and offset against the pointer */}
                    <div
                      data-mouse-rim
                      aria-hidden="true"
                      className="absolute inset-0 bg-accent opacity-45 blur-[5px] [mask-position:50%_0%] [mask-repeat:no-repeat] [mask-size:cover] [transform:translate3d(0,-3px,0)]"
                      style={{ maskImage: `url("${img.src}")`, WebkitMaskImage: `url("${img.src}")` }}
                    />
                    {/* eslint-disable-next-line @next/next/no-img-element -- getImageProps: one file for the image and its mask */}
                    <img
                      {...img}
                      style={portrait?.style}
                      alt={portrait?.alt || `Portrait of ${opening.name}`}
                      data-portrait-img
                      loading="eager"
                      fetchPriority="high"
                      className="absolute inset-0 size-full object-cover object-[50%_0%] grayscale"
                    />
                  </div>
                  {/* contact shadow */}
                  <div aria-hidden="true" className="absolute -bottom-[2%] left-1/2 h-[9%] w-[78%] -translate-x-1/2 rounded-[50%] bg-[radial-gradient(ellipse_at_center,rgb(0_0_0/0.9),transparent_70%)]" />
                </div>
                </div>
              </div>
            </div>
          )}

          <div data-scroll-ui className="mt-[clamp(0.6rem,1.6svh,1.2rem)]">
            <div data-hero-play data-hero-in>
              <PlayButton label={opening.playLabel} />
            </div>
          </div>
        </div>

        {/* Supporting text */}
        <div data-scroll-ui className="absolute inset-x-0 bottom-[clamp(1.2rem,4.5svh,3rem)] px-gutter [@media(max-height:500px)]:hidden">
          <div data-hero-support data-hero-in className="flex items-end justify-between gap-8">
            <div className="max-w-[19rem]">
              <p data-support-line className="text-sm text-accent">
                {opening.greeting} I am {opening.name}
              </p>
              <p data-support-line className="mt-3 font-display text-[0.95rem] leading-snug font-semibold text-snow lg:text-[1.05rem]">
                {opening.role}
              </p>
              <p data-support-line className="mt-1.5 text-[0.86rem] leading-relaxed text-muted [@media(max-height:700px)]:hidden">
                {opening.tagline}
              </p>
            </div>
            <ul aria-label="Disciplines" className="hidden text-right text-[0.8rem] leading-[1.7] text-muted md:block">
              {disciplines.map((name) => (
                <li key={name} data-support-line>
                  {name}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
