"use client";

import Link from "next/link";
import { useRef, type MouseEvent } from "react";
import type { Project } from "@/types";
import { gsap, useGSAP, MQ, warmImages } from "@/lib/gsap";
import { velocity } from "@/lib/velocity";
import { isPlainClick, openProject } from "@/lib/transition";
import { Tilt } from "@/components/animations/Tilt";
import { SplitReveal } from "@/components/animations/SplitReveal";
import { WorkCover } from "@/components/projects/WorkCover";

/**
 * One project on the works page: the artwork large, and its title, summary and count.
 *
 * Scroll: the frame opens from a rounded inset (cinematic mask) while tipping up out of
 * perspective, the artwork inside settles from a zoom and drifts (parallax), and fast
 * scrolling skews it slightly. Hover: a 3D tilt; the Play cursor opens the project with
 * the shared-element transition.
 */
export function WorkChapter({ project, index }: { project: Project; index: number }) {
  const root = useRef<HTMLElement>(null);
  const cover = useRef<HTMLDivElement>(null);
  const flip = index % 2 === 1;

  useGSAP(
    () => {
      const el = root.current;
      if (!el) return;
      const mm = gsap.matchMedia();
      mm.add(MQ.motion, () => {
        const frame = el.querySelector<HTMLElement>("[data-chapter-frame]");
        const art = el.querySelector<HTMLElement>("[data-chapter-art]");
        const skew = el.querySelector<HTMLElement>("[data-chapter-skew]");
        if (!frame || !art || !skew) return;
        warmImages(el);
        gsap.fromTo(
          frame,
          { clipPath: "inset(14% 12% 14% 12% round 28px)", rotationX: 16, transformPerspective: 1400, transformOrigin: "50% 100%" },
          {
            clipPath: "inset(0% 0% 0% 0% round 4px)",
            rotationX: 0,
            ease: "none",
            scrollTrigger: { trigger: frame, start: "top bottom", end: "center 55%", scrub: true },
          },
        );
        gsap.fromTo(art, { scale: 1.28, yPercent: -5 }, { scale: 1.04, yPercent: 5, ease: "none", scrollTrigger: { trigger: frame, start: "top bottom", end: "bottom top", scrub: true } });
        gsap.from(el.querySelectorAll("[data-chapter-meta]"), {
          y: 30,
          opacity: 0,
          duration: 1,
          stagger: 0.08,
          scrollTrigger: { trigger: el, start: "top 70%", toggleActions: "play none none none" },
        });

        // velocity: a slight skew and squash while the page moves fast
        let visible = false;
        const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
        io.observe(el);
        const setSkew = gsap.quickSetter(skew, "skewY", "deg");
        const setScale = gsap.quickSetter(skew, "scaleY");
        let cur = 0;
        const tick = () => {
          if (!visible) return;
          cur += (velocity.get() - cur) * 0.12;
          if (Math.abs(cur) < 0.01) cur = 0;
          setSkew(gsap.utils.clamp(-3.5, 3.5, cur * 0.09));
          setScale(1 - Math.min(Math.abs(cur) * 0.0012, 0.04));
        };
        gsap.ticker.add(tick);
        return () => {
          gsap.ticker.remove(tick);
          io.disconnect();
        };
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  const open = (e: MouseEvent) => {
    if (!isPlainClick(e)) return;
    if (openProject(project.slug, { el: cover.current, point: { x: e.clientX, y: e.clientY } })) e.preventDefault();
  };

  return (
    <article
      ref={root}
      id={`chapter-${project.slug}`}
      data-work-item
      aria-labelledby={`chapter-${project.slug}-title`}
      className="relative grid grid-cols-1 items-end gap-x-[5vw] gap-y-8 px-gutter py-[10vh] lg:grid-cols-12 lg:py-[14vh]"
    >
      <div className={`lg:col-span-8 ${flip ? "lg:order-2" : ""}`}>
        <Link href={project.href} onClick={open} data-cursor="play" draggable={false} aria-label={`Open ${project.title}`} className="group block outline-offset-8">
          <div data-chapter-skew className="origin-center">
            <Tilt max={5} glare>
              <div data-chapter-frame className="relative aspect-[4/3] overflow-hidden rounded-[4px] bg-surface sm:aspect-[16/10]">
                <div ref={cover} data-work-card={project.slug} className="absolute inset-0 overflow-hidden" style={{ background: project.coverTone }}>
                  <div data-chapter-art className="absolute inset-0 transition-[filter] duration-700">
                    <WorkCover project={project} sizes="(min-width: 1024px) 66vw, 100vw" />
                  </div>
                </div>
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute top-4 left-4 rounded-full bg-paper/80 px-3 py-1.5 font-display text-[0.72rem] font-semibold text-snow backdrop-blur-md [transform:translateZ(50px)]"
                >
                  {project.number} / {project.category}
                </span>
              </div>
            </Tilt>
          </div>
        </Link>
      </div>

      <div className={`lg:col-span-4 ${flip ? "lg:order-1" : ""}`}>
        <p data-chapter-meta aria-hidden="true" className="display text-[clamp(4.5rem,9vw,9rem)] text-transparent [-webkit-text-stroke:1px_var(--color-accent)]">
          {project.number}
        </p>
        <p data-chapter-meta className="eyebrow mt-4 text-accent">
          {project.category}
        </p>
        <SplitReveal as="h2" id={`chapter-${project.slug}-title`} by="chars" className="portfolio-heading mt-3 text-[clamp(2.4rem,4.6vw,4.8rem)] text-snow">
          {project.title}
        </SplitReveal>
        {project.summary && (
          <SplitReveal as="p" className="mt-5 max-w-[24rem] text-[1rem] leading-relaxed text-muted" delay={0.15}>
            {project.summary}
          </SplitReveal>
        )}
        <div data-chapter-meta className="mt-8 flex items-center justify-between gap-6 border-t border-line pt-5">
          <p className="text-[0.85rem] text-muted">
            {project.count > 0 && (
              <>
                <span className="font-display text-[1.4rem] font-bold text-snow tabular-nums">{project.count}</span> {project.count === 1 ? "piece" : "pieces"}
              </>
            )}
            {project.subtitle && !/\d/.test(project.subtitle) ? <span className="ml-2">· {project.subtitle}</span> : null}
          </p>
          <Link href={project.href} onClick={open} data-cursor="link" className="group/o flex items-center gap-3 text-[0.85rem] font-medium">
            <span className="relative">
              Open project
              <span aria-hidden="true" className="absolute inset-x-0 -bottom-0.5 h-px origin-right scale-x-0 bg-accent transition-transform duration-500 ease-[var(--ease-settle)] group-hover/o:origin-left group-hover/o:scale-x-100" />
            </span>
            <span aria-hidden="true" className="flex size-10 items-center justify-center rounded-full bg-accent text-night transition-transform duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover/o:scale-110">
              <svg viewBox="0 0 24 24" className="ml-0.5 size-3.5 fill-current">
                <path d="M6 3.8v16.4c0 .8.9 1.3 1.6.9l13-8.2c.6-.4.6-1.4 0-1.8l-13-8.2C6.9 2.5 6 3 6 3.8z" />
              </svg>
            </span>
          </Link>
        </div>
      </div>
    </article>
  );
}
