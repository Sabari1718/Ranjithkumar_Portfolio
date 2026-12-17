"use client";

import Link from "next/link";
import { useRef } from "react";
import { ArrowUpRight } from "lucide-react";
import { projectList } from "@/lib/project-list";
import { useContent } from "@/components/ContentProvider";
import { openProject } from "@/lib/transition";
import { WorkCover, coverAspect } from "./WorkCover";

/**
 * Footer of a project page: the next project. Its cover opens it with the same
 * shared-element transition as the gallery.
 */
export function NextProject({ slug }: { slug: string }) {
  const cover = useRef<HTMLDivElement>(null);
  const projects = projectList(useContent());
  const next = projects[(projects.findIndex((p) => p.slug === slug) + 1) % projects.length];
  if (!next || next.slug === slug) return null;
  return (
    <section aria-label="Next project" className="depth-scene relative isolate overflow-hidden border-t border-line bg-paper px-gutter py-[12vh]">
      <Link
        href={next.href}
        onClick={(e) => {
          if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
          if (openProject(next.slug, { el: cover.current, point: { x: e.clientX, y: e.clientY } })) e.preventDefault();
        }}
        className="group grid grid-cols-1 items-end gap-8 md:grid-cols-[minmax(0,1fr)_auto]"
        data-cursor="play"
      >
        <div className="min-w-0">
          <p className="eyebrow case-meta text-muted">
            Next project — {next.number}
          </p>
          <h2 className="case-title mt-4 text-snow transition-colors duration-500 group-hover:text-accent group-focus-visible:text-accent">
            {next.title}
          </h2>
          <p className="case-body mt-4 flex items-center gap-2 text-muted">
            <span className="link-underline">{next.summary}</span>
            <ArrowUpRight className="size-4 shrink-0 transition-transform duration-500 group-hover:translate-x-1 group-hover:-translate-y-1" strokeWidth={1.5} />
          </p>
        </div>
        <div
          ref={cover}
          className="relative w-[58vw] overflow-hidden rounded-2xl ring-1 ring-accent/25 motion-safe:transition-transform motion-safe:duration-700 motion-safe:ease-[var(--ease-settle)] motion-safe:group-hover:scale-[1.03] md:w-[24vw]"
          style={{ aspectRatio: coverAspect(next) }}
        >
          <WorkCover project={next} sizes="(min-width: 768px) 24vw, 58vw" />
        </div>
      </Link>
    </section>
  );
}
