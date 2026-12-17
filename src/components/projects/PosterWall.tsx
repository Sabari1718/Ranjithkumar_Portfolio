"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { useContent } from "@/components/ContentProvider";
import { artwork } from "@/lib/artworks";
import { isExternal } from "@/lib/pictures";
import { gsap, useGSAP, MQ, queueRefresh } from "@/lib/gsap";
import { DragRail } from "@/components/animations/DragRail";
import { Lightbox, type LightboxItem } from "./Lightbox";

/**
 * The posters as a coverflow: a horizontal rail you can drag and throw, each poster
 * turning on its axis by its distance from the centre. The whole rail leans towards
 * the pointer; the Play cursor opens a zoomable fullscreen viewer with previous/next.
 */
export function PosterWall({ slug, title }: { slug: string; title: string }) {
  const posterWorks = artwork(useContent(), slug);
  const items: LightboxItem[] = posterWorks.map((p) => ({
    key: p.slug,
    image: p.image,
    alt: `${p.title} — social media poster`,
    title: p.title,
    caption: "Social media poster",
  }));
  const root = useRef<HTMLElement>(null);
  const [open, setOpen] = useState<number | null>(null);

  useGSAP(
    () => {
      queueRefresh();
      const mm = gsap.matchMedia();
      mm.add(`${MQ.motion} and ${MQ.fine}`, () => {
        const stage = root.current?.querySelector<HTMLElement>("[data-stage]");
        if (!stage) return;
        const rx = gsap.quickTo(stage, "rotationX", { duration: 1.4, ease: "power3" });
        const onMove = (e: PointerEvent) => rx(((e.clientY / innerHeight) * 2 - 1) * -5);
        window.addEventListener("pointermove", onMove, { passive: true });
        return () => window.removeEventListener("pointermove", onMove);
      });
      mm.add(MQ.motion, () => {
        gsap.from("[data-poster]", {
          y: 100,
          rotationY: -35,
          opacity: 0,
          duration: 1.3,
          stagger: 0.06,
          ease: "settle",
          scrollTrigger: { trigger: root.current, start: "top 75%", toggleActions: "play none none none" },
        });
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <section ref={root} aria-label="Social media posters" className="pt-[10vh] pb-[14vh]">
      <header className="mb-[4vh] flex items-end justify-between gap-6 px-gutter">
        <h2 className="case-heading">{title}</h2>
        <p className="eyebrow case-meta text-muted tabular-nums">{String(posterWorks.length).padStart(2, "0")} {posterWorks.length === 1 ? "poster" : "posters"} · drag</p>
      </header>
      <div className="[perspective:1600px]">
        <div data-stage className="[transform-style:preserve-3d]">
          <DragRail id="posters" label="Social media posters" itemClassName="w-[min(72vw,22rem)] lg:w-[clamp(20rem,28vw,30rem)]" depth={1.4}>
            {posterWorks.map((poster, i) => (
              <button
                key={poster.slug}
                type="button"
                data-poster
                draggable={false}
                onClick={() => setOpen(i)}
                data-cursor="play"
                aria-label={`${poster.title} — open fullscreen`}
                className="group block w-full text-left"
              >
                <span
                  className="relative block overflow-hidden rounded-[3px] bg-surface shadow-[0_40px_70px_-34px_rgba(0,0,0,1)]"
                  style={{ aspectRatio: `${poster.image.width} / ${poster.image.height}` }}
                >
                  <Image
                    src={poster.image.src} unoptimized={isExternal(poster.image.src)}
                    alt={`${poster.title} — social media poster`}
                    fill
                    draggable={false}
                    sizes="(min-width: 1024px) 30vw, 72vw"
                    className="object-cover transition-transform duration-[1.1s] ease-[var(--ease-settle)] group-hover:scale-[1.05]"
                    {...(poster.image.blurDataURL ? { placeholder: "blur" as const, blurDataURL: poster.image.blurDataURL } : {})}
                  />
                </span>
                <span className="mt-4 flex items-baseline justify-between gap-3">
                  <span className="truncate case-value font-medium">{poster.title}</span>
                  <span className="eyebrow shrink-0 text-[0.75rem] text-muted tabular-nums">{String(i + 1).padStart(2, "0")}</span>
                </span>
              </button>
            ))}
          </DragRail>
        </div>
      </div>
      <Lightbox items={items} index={open} onChange={setOpen} onClose={() => setOpen(null)} tone="dark" zoomable />
    </section>
  );
}
