"use client";

import Link from "next/link";
import { useRef } from "react";
import { useContent } from "@/components/ContentProvider";
import { projectList } from "@/lib/project-list";
import { gsap, useGSAP, MQ, SplitText } from "@/lib/gsap";
import { ui } from "@/lib/store";
import { isPlainClick, openProject } from "@/lib/transition";
import { WorkCover } from "@/components/projects/WorkCover";

/**
 * The works page opening: SELECTED / WORKS turns in letter by letter in 3D, then the
 * projects arrive as covers out of the depth, one after another. It waits for the intro
 * or the Play transition to finish, so it plays as the black clears.
 */
export function WorksIntro() {
  const content = useContent();
  const labels = content.labels?.[0] ?? {};
  const projects = projectList(content);
  const total = projects.reduce((n, p) => n + p.count, 0);
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const el = root.current;
      if (!el) return;
      const mm = gsap.matchMedia();
      mm.add(MQ.reduce, () => {
        el.querySelectorAll<HTMLElement>("[data-reveal]").forEach((n) => (n.dataset.revealed = ""));
      });
      mm.add(MQ.motion, () => {
        let tl: gsap.core.Timeline | null = null;
        let split: SplitText | null = null;
        let lines: SplitText | null = null;
        let alive = true;
        let unsub = () => {};
        const build = () => {
          if (!alive) return;
          split = SplitText.create(el.querySelectorAll("[data-works-word]"), { type: "chars" });
          lines = SplitText.create(el.querySelectorAll("[data-works-line]"), { type: "lines", mask: "lines" });
          el.querySelectorAll<HTMLElement>("[data-reveal]").forEach((n) => (n.dataset.revealed = ""));
          tl = gsap
            .timeline({ paused: true, defaults: { ease: "settle" } })
            .from(split.chars, {
              rotationX: -100,
              yPercent: 60,
              z: -300,
              opacity: 0,
              transformPerspective: 1000,
              transformOrigin: "50% 50% -0.3em",
              duration: 1.5,
              stagger: 0.045,
              ease: "expo.out",
            })
            .from(lines.lines, { yPercent: 110, rotation: 2, transformOrigin: "0% 100%", duration: 1.1, stagger: 0.06 }, 0.45)
            .from(
              "[data-works-thumb]",
              { z: -700, rotationY: -38, rotationX: 14, opacity: 0, transformPerspective: 1100, duration: 1.6, stagger: 0.1, ease: "expo.out" },
              0.35,
            )
            .from("[data-works-rule]", { scaleX: 0, transformOrigin: "0% 50%", duration: 1.4, ease: "cine" }, 0.3);
          const ready = () => ui.get().introDone && !ui.get().transitioning;
          if (ready()) tl.play();
          else unsub = ui.subscribe(() => ready() && tl?.paused() && tl.progress() === 0 && tl.play());
        };
        if (document.fonts?.status === "loaded") build();
        else document.fonts.ready.then(build);
        return () => {
          alive = false;
          unsub();
          tl?.revert();
          split?.revert();
          lines?.revert();
        };
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <header
      ref={root}
      data-works-intro
      className="relative isolate flex min-h-[100svh] flex-col justify-end overflow-hidden px-gutter pt-[calc(var(--nav-h)+8vh)] pb-[8vh]"
    >
      {/* light, continuing the hero's */}
      <div aria-hidden="true" className="pointer-events-none absolute -top-[30%] -right-[20%] -z-10 aspect-square w-[90vmax] rounded-full bg-[radial-gradient(circle,var(--accent-haze),transparent_62%)]" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-[40%] -left-[25%] -z-10 aspect-square w-[70vmax] rounded-full bg-[radial-gradient(circle,var(--color-surface),transparent_62%)]" />

      <p data-reveal className="eyebrow mb-6 flex items-center gap-3 text-muted">
        <span data-works-line className="flex items-center gap-3">
          <span aria-hidden="true" className="mr-3 inline-block size-2 rounded-full bg-accent" />
          Portfolio — {String(projects.length).padStart(2, "0")} {projects.length === 1 ? "project" : "projects"} · {total} {total === 1 ? "piece" : "pieces"}
        </span>
      </p>

      <h1 data-reveal aria-label={`${labels.worksTitle} ${labels.worksAccent}`.trim()} className="portfolio-heading text-[clamp(3.6rem,14.7vw,15rem)] text-snow">
        <span data-works-word aria-hidden="true" className="block">
          {labels.worksTitle}
        </span>
        <span data-works-word aria-hidden="true" className="block text-accent">
          {labels.worksAccent}
        </span>
      </h1>

      <span data-works-rule aria-hidden="true" className="mt-[5vh] block h-px w-full bg-line" />

      <div className="mt-[4vh] grid grid-cols-1 items-end gap-8 lg:grid-cols-[minmax(0,1fr)_auto]">
        <p data-reveal className="max-w-[26rem] text-[0.98rem] leading-relaxed text-muted">
          <span data-works-line className="block">
            {labels.worksText}
          </span>
        </p>
        <ol data-reveal className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4 lg:max-w-[42rem]">
          {projects.slice(0, 8).map((p) => (
            <li key={p.slug} data-works-thumb>
              <Link
                href={p.href}
                data-cursor="play"
                onClick={(e) => {
                  if (!isPlainClick(e)) return;
                  const el = e.currentTarget.querySelector<HTMLElement>("[data-thumb-cover]");
                  if (openProject(p.slug, { el, point: { x: e.clientX, y: e.clientY } })) e.preventDefault();
                }}
                className="group block w-full sm:w-[clamp(6rem,14vw,9.5rem)]"
              >
                <span data-thumb-cover className="relative block aspect-square overflow-hidden rounded-[3px] transition-transform duration-700 ease-[var(--ease-settle)] group-hover:-translate-y-1.5">
                  <WorkCover project={p} sizes="(min-width: 1024px) 10vw, 22vw" />
                </span>
                <span className="mt-2.5 flex items-baseline gap-2 text-[0.8rem] leading-tight">
                  <span className="eyebrow text-[0.58rem] text-accent">{p.number}</span>
                  <span className="truncate font-medium text-snow/85 group-hover:text-snow">{p.title}</span>
                </span>
              </Link>
            </li>
          ))}
        </ol>
      </div>
    </header>
  );
}
