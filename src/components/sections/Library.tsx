"use client";

import Image from "next/image";
import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import type { ImageAsset } from "@/types";
import { DragRail } from "@/components/animations/DragRail";
import { Lightbox, type LightboxItem } from "@/components/projects/Lightbox";
import { useContent } from "@/components/ContentProvider";
import { artwork } from "@/lib/artworks";
import { lines, type PublicContent } from "@/lib/content-fields";
import { picture, isExternal } from "@/lib/pictures";
import { projectList } from "@/lib/project-list";
import { openProject } from "@/lib/transition";

type Shelf = {
  id: string;
  slug: string;
  title: string;
  /** Under each piece; empty shows the piece's own caption. */
  kind: string;
  /** Card frame: logos sit on white like in the portfolio, the rest show edge to edge. */
  frame: "white" | "bleed";
  width: string;
  items: (LightboxItem & { image: ImageAsset })[];
  tone: "dark" | "light";
  zoomable?: boolean;
};

/** One shelf for every project that has pieces of its own. */
function shelvesOf(content: PublicContent): Shelf[] {
  return (content.projects ?? []).flatMap((project): Shelf[] => {
    const base = { id: `shelf-${project.slug}`, slug: project.slug, title: project.title };
    const pieces = artwork(content, project.slug);
    if (project.template === "logos")
      return [{ ...base, kind: "Logo", frame: "white", width: "w-[clamp(220px,24vw,340px)]", tone: "light", items: pieces.map((l) => ({ key: l.slug, image: l.image, alt: `${l.name} logo`, title: l.name, caption: "Logo design" })) }];
    if (project.template === "posters")
      return [{ ...base, kind: "Poster", frame: "bleed", width: "w-[clamp(200px,20vw,300px)]", tone: "dark", zoomable: true, items: pieces.map((p) => ({ key: p.slug, image: p.image, alt: `${p.title} — social media poster`, title: p.title, caption: "Social media poster" })) }];
    if (project.template === "packaging")
      return [{ ...base, kind: "", frame: "bleed", width: "w-[clamp(210px,21vw,320px)]", tone: "dark", zoomable: true, items: pieces.map((p) => ({ key: p.slug, image: p.image, alt: `${p.brand} ${p.product} packaging`, title: [p.brand, p.product].filter(Boolean).join(" — "), caption: p.category })) }];
    const gallery = lines(project.gallery).flatMap((src) => picture(content, src) ?? []);
    return [{ ...base, kind: project.category, frame: "bleed", width: "w-[clamp(210px,21vw,320px)]", tone: "dark", zoomable: true, items: gallery.map((image, i) => ({ key: `${project.slug}-${i}`, image, alt: `${project.title}, image ${i + 1}`, title: `${project.title} ${i + 1}`, caption: project.category })) }];
  }).filter((shelf) => shelf.items.length > 0);
}

/**
 * The library: every piece of original artwork, shelved by category like albums in a
 * music library. Each shelf is a rail you can throw; each piece opens fullscreen.
 */
export function Library() {
  const content = useContent();
  const projects = projectList(content);
  const getProject = (slug: string) => projects.find((p) => p.slug === slug);
  const shelves = shelvesOf(content);

  // the shelf stays set while the viewer closes, so it can animate out
  const [shelfIndex, setShelfIndex] = useState(0);
  const [index, setIndex] = useState<number | null>(null);
  const active = shelves[shelfIndex];

  return (
    <div className="mt-[14vh] space-y-[9vh]">
      {shelves.map((shelf, s) => {
        const project = getProject(shelf.slug);
        return (
          <section key={shelf.id} aria-labelledby={`${shelf.id}-title`}>
            <div className="mb-1 flex items-end justify-between gap-6 px-gutter">
              <div>
                <p className="eyebrow text-[0.62rem] text-muted tabular-nums">
                  {String(shelf.items.length).padStart(2, "0")} {shelf.items.length === 1 ? "piece" : "pieces"}
                </p>
                <h3 id={`${shelf.id}-title`} className="mt-2 font-display text-[clamp(1.5rem,2.6vw,2.4rem)] leading-none font-bold tracking-[-0.035em]">
                  {shelf.title}
                </h3>
              </div>
              {project && (
                <a
                  href={project.href}
                  data-cursor="hover"
                  onClick={(e) => {
                    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                    if (openProject(project.slug, { point: { x: e.clientX, y: e.clientY } })) e.preventDefault();
                  }}
                  className="group flex shrink-0 items-center gap-1.5 text-[0.85rem] font-medium text-muted transition-colors hover:text-snow"
                >
                  <span className="link-underline">Show all</span>
                  <ArrowUpRight className="size-4 transition-transform duration-500 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" strokeWidth={1.75} />
                </a>
              )}
            </div>
            <DragRail id={shelf.id} label={shelf.title} itemClassName={shelf.width} depth={0.8}>
              {shelf.items.map((item, i) => (
                <button
                  key={item.key}
                  type="button"
                  draggable={false}
                  onClick={() => {
                    setShelfIndex(s);
                    setIndex(i);
                  }}
                  data-cursor="play"
                  aria-label={`${item.title} — open fullscreen`}
                  className="group block w-full text-left"
                >
                  <span
                    className={`relative block overflow-hidden rounded-[3px] shadow-[0_20px_40px_-26px_rgba(0,0,0,0.9)] transition-[translate,box-shadow] duration-700 ease-[var(--ease-settle)] group-hover:-translate-y-2 group-hover:shadow-[0_40px_70px_-30px_rgba(0,0,0,1)] group-focus-visible:-translate-y-2 ${shelf.frame === "white" ? "bg-white" : "bg-surface"}`}
                    style={{ aspectRatio: `${item.image.width} / ${item.image.height}` }}
                  >
                    <Image
                      src={item.image.src}
                      unoptimized={isExternal(item.image.src)}
                      alt={item.alt}
                      fill
                      draggable={false}
                      sizes="(min-width: 1024px) 24vw, 60vw"
                      className={`transition-transform duration-[1.1s] ease-[var(--ease-settle)] group-hover:scale-[1.05] ${shelf.frame === "white" ? "object-contain" : "object-cover"}`}
                      {...(item.image.blurDataURL && shelf.frame === "bleed" ? { placeholder: "blur" as const, blurDataURL: item.image.blurDataURL } : {})}
                    />
                  </span>
                  <span className="mt-3 flex items-baseline justify-between gap-3">
                    <span className="truncate text-[0.92rem] font-medium">{item.title}</span>
                    <span className="eyebrow shrink-0 text-[0.58rem] text-muted tabular-nums">{String(i + 1).padStart(2, "0")}</span>
                  </span>
                  <span className="mt-0.5 block text-[0.8rem] text-muted">{shelf.kind || item.caption}</span>
                </button>
              ))}
            </DragRail>
          </section>
        );
      })}
      {active && (
        <Lightbox
          items={active.items}
          index={index}
          onChange={setIndex}
          onClose={() => setIndex(null)}
          tone={active.tone}
          zoomable={active.zoomable}
          padded={active.frame === "white"}
        />
      )}
    </div>
  );
}
