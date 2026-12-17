"use client";

import dynamic from "next/dynamic";
import { getImageProps } from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type MouseEvent } from "react";
import useEmblaCarousel from "embla-carousel-react";
import { ArrowUpRight } from "lucide-react";
import { projectList } from "@/lib/project-list";
import { isExternal } from "@/lib/pictures";
import { useContent } from "@/components/ContentProvider";
import { useInView, useInViewOnce, useMediaQuery, useWebGL } from "@/hooks";
import { gsap, useGSAP, MQ, SplitText, queueRefresh, warmImages } from "@/lib/gsap";
import { getLenis } from "@/lib/scroll";
import { ui, useStore } from "@/lib/store";
import { isPlainClick, openProject } from "@/lib/transition";
import { SplitReveal } from "@/components/animations/SplitReveal";
import { Magnetic } from "@/components/animations/Magnetic";
import { WorkCover } from "@/components/projects/WorkCover";
import type { ArtworkPlane } from "@/components/effects/ArtworkCanvas";

const ArtworkCanvas = dynamic(() => import("@/components/effects/ArtworkCanvas"), { ssr: false });

/** Where the page scroll drives the gallery; everywhere else it is a swipe carousel. */
const PINNED = `${MQ.desktop} and ${MQ.motion}`;
const SWIPED = "(max-width: 1023px), (prefers-reduced-motion: reduce)";

/**
 * Selected work: a horizontal gallery of large artwork. On desktop the section pins and
 * the scroll carries it sideways; titles turn in letter by letter as each piece enters,
 * and the artwork bows with the speed and ripples under the pointer (ArtworkCanvas). On
 * smaller screens the same markup is an Embla carousel.
 */
export function FeaturedWork() {
  const content = useContent();
  const labels = content.labels?.[0] ?? {};
  const projects = projectList(content, true);
  // Covers made of one image are drawn in WebGL; the logo mosaic stays in the DOM.
  const planes: ArtworkPlane[] = projects.flatMap((p) =>
    p.cover && !p.mosaic
      ? [{ slug: p.slug, src: getImageProps({ src: p.cover.src, unoptimized: isExternal(p.cover.src), alt: "", width: 1200, height: 750 }).props.src, tone: p.coverTone, contain: p.coverFit === "contain" }]
      : [],
  );
  const root = useRef<HTMLElement>(null);
  const bar = useRef<HTMLSpanElement>(null);
  const [current, setCurrent] = useState(0);
  const [glReady, setGlReady] = useState(false);
  const transitioning = useStore(ui, (s) => s.transitioning, false);
  const desktop = useMediaQuery(`${PINNED} and ${MQ.fine}`);
  const webgl = useWebGL();
  const near = useInView(root, "200px");
  const seen = useInViewOnce(root, "900px");

  const [viewport, embla] = useEmblaCarousel({ active: false, align: "start", breakpoints: { [SWIPED]: { active: true } } });

  useEffect(() => {
    if (!embla) return;
    const update = () => {
      if (!window.matchMedia(SWIPED).matches) return;
      setCurrent(embla.selectedScrollSnap());
      if (bar.current) bar.current.style.transform = `scaleX(${Math.max(0.08, Math.min(1, embla.scrollProgress()))})`;
    };
    update();
    embla.on("scroll", update).on("select", update).on("reInit", update);
    return () => {
      embla.off("scroll", update).off("select", update).off("reInit", update);
    };
  }, [embla]);

  useGSAP(
    () => {
      queueRefresh();
      const el = root.current;
      if (!el) return;
      const mm = gsap.matchMedia();
      mm.add(PINNED, () => {
        const stage = el.querySelector<HTMLElement>("[data-gallery-stage]")!;
        const clip = el.querySelector<HTMLElement>("[data-gallery-viewport]")!;
        const track = el.querySelector<HTMLElement>("[data-gallery-track]")!;
        const panels = gsap.utils.toArray<HTMLElement>("[data-gallery-panel]", el);
        const distance = () => Math.max(0, track.scrollWidth - clip.clientWidth);
        const mark = (progress: number) => {
          setCurrent(Math.round(progress * (panels.length - 1)));
          if (bar.current) bar.current.style.transform = `scaleX(${Math.max(0.04, progress)})`;
        };
        warmImages(el);

        const travel = gsap.to(track, {
          x: () => -distance(),
          ease: "none",
          scrollTrigger: {
            trigger: stage,
            start: "top top",
            end: () => `+=${distance()}`,
            pin: true,
            scrub: true,
            invalidateOnRefresh: true,
            onUpdate: (self) => mark(self.progress),
            onRefresh: (self) => mark(self.progress),
          },
        });

        const splits = panels.slice(1).map((panel) => {
          const split = SplitText.create(panel.querySelector("[data-gallery-title]"), { type: "words,chars" });
          gsap.from(split.chars, {
            yPercent: 60,
            rotationX: -90,
            opacity: 0,
            transformPerspective: 700,
            duration: 1,
            stagger: 0.025,
            ease: "expo.out",
            scrollTrigger: { trigger: panel, containerAnimation: travel, start: "left 80%", toggleActions: "play none none none" },
          });
          return split;
        });

        // Keyboard focus on a piece off to the side: scroll the page to it, not the box.
        const onFocus = (e: FocusEvent) => {
          const target = e.target as HTMLElement;
          const panel = target.closest<HTMLElement>("[data-gallery-panel]");
          const st = travel.scrollTrigger;
          if (!panel || !st || !target.matches(":focus-visible")) return;
          clip.scrollLeft = 0;
          const y = st.start + gsap.utils.clamp(0, distance(), panel.offsetLeft - clip.clientWidth * 0.15);
          const lenis = getLenis();
          if (lenis) lenis.scrollTo(y, { duration: 0.8 });
          else window.scrollTo({ top: y });
        };
        track.addEventListener("focusin", onFocus);
        return () => {
          track.removeEventListener("focusin", onFocus);
          splits.forEach((s) => s.revert());
        };
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  const open = (slug: string) => (e: MouseEvent<HTMLElement>) => {
    if (e.defaultPrevented || !isPlainClick(e)) return;
    const el = e.currentTarget.closest("[data-gallery-panel]")?.querySelector<HTMLElement>("[data-gallery-art]");
    if (openProject(slug, { el, point: { x: e.clientX, y: e.clientY } })) e.preventDefault();
  };

  const showGl = desktop && webgl && seen;
  const glOn = showGl && glReady && !transitioning;
  const onReady = useCallback(() => setGlReady(true), []);

  return (
    <section ref={root} id="work" aria-labelledby="featured-title" data-gl={glOn ? "on" : "off"} className="border-t border-line bg-paper">
      <div data-gallery-stage className="relative flex flex-col justify-center overflow-hidden pt-[calc(var(--nav-h)+1rem)] pb-12 lg:h-[100svh] lg:pb-8">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-5 px-gutter lg:mb-[3svh]">
          <SplitReveal as="h2" id="featured-title" className="portfolio-heading text-[clamp(2.6rem,min(6vw,10svh),6rem)] text-snow">
            {labels.workTitle} <span className="text-accent">{labels.workAccent}</span>
          </SplitReveal>
          <Link href="/work" className="link-underline inline-flex items-center gap-2 pb-1 text-sm">
            {labels.workLink || "All projects"} <ArrowUpRight aria-hidden="true" size={16} />
          </Link>
        </div>

        <div ref={viewport} data-gallery-viewport className="-mb-4 overflow-hidden pb-4">
          <div data-gallery-track className="flex w-full touch-pan-y">
            {projects.map((project, i) => (
              <article key={project.slug} data-gallery-panel className={`w-[88vw] shrink-0 pl-[var(--gutter)] sm:w-[70vw] lg:w-[calc(50svh*1.6+6vw)] ${i === projects.length - 1 ? "pr-[var(--gutter)]" : ""}`}>
                <Link href={project.href} onClick={open(project.slug)} draggable={false} data-cursor="play" aria-label={`Open ${project.title}`} className="group block outline-offset-4">
                  <div data-gallery-art {...(project.mosaic ? {} : { "data-gl-art": project.slug })} className="relative aspect-[16/10] overflow-hidden bg-surface">
                    <WorkCover project={project} sizes="(min-width: 1024px) 60vw, 86vw" className={project.mosaic ? "transition-transform duration-[1.1s] ease-[var(--ease-settle)] motion-safe:group-hover:scale-[1.04]" : ""} />
                  </div>
                </Link>
                <div className="mt-4 flex items-start justify-between gap-5 [perspective:900px]">
                  <Magnetic strength={0.12}>
                    <Link href={project.href} onClick={open(project.slug)} draggable={false} data-cursor="link" className="block">
                      <h3 data-gallery-title className="portfolio-heading text-[clamp(1.6rem,min(3.2vw,5.6svh),3.4rem)]">{project.title}</h3>
                    </Link>
                  </Magnetic>
                  <p className="shrink-0 pt-2 text-right text-sm text-muted">{project.category}</p>
                </div>
              </article>
            ))}
          </div>
        </div>

        <div aria-hidden="true" className="mt-7 flex items-center gap-5 px-gutter text-sm text-muted tabular-nums lg:mt-[3svh]">
          <span className="text-snow">{String(current + 1).padStart(2, "0")}</span>
          <span className="h-px flex-1 bg-line">
            <span ref={bar} className="block h-px origin-left bg-accent [transform:scaleX(0.04)]" />
          </span>
          <span>{String(projects.length).padStart(2, "0")}</span>
        </div>

        {showGl && (
          <div aria-hidden="true" className={`pointer-events-none absolute inset-0 ${glOn ? "" : "opacity-0"}`}>
            <ArtworkCanvas art={planes} stage={root} active={near} onReady={onReady} />
          </div>
        )}
      </div>
    </section>
  );
}
