"use client";

import { useRef } from "react";
import { SplitReveal } from "@/components/animations/SplitReveal";
import { useContent } from "@/components/ContentProvider";
import { VideoPlayer } from "@/components/projects/VideoPlayer";
import { gsap, useGSAP, MQ, queueRefresh } from "@/lib/gsap";

/** Video projects: featured ones across the full width, the rest two by two. */
export function VideoShowcase() {
  const content = useContent();
  const labels = content.labels?.[0] ?? {};
  const videos = content.videos ?? [];
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      queueRefresh();
      const mm = gsap.matchMedia();
      mm.add(MQ.motion, () => {
        gsap.utils.toArray<HTMLElement>("[data-video]", root.current).forEach((item) => {
          gsap.from(item, { y: 60, rotationX: 10, opacity: 0, transformPerspective: 1200, transformOrigin: "50% 100%", duration: 1.1, ease: "settle", clearProps: "transform,opacity", scrollTrigger: { trigger: item, start: "top 88%", toggleActions: "play none none none" } });
        });
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <section ref={root} id="videos" aria-labelledby="videos-title" className="scroll-mt-[var(--nav-h)] border-t border-line bg-paper px-gutter py-[clamp(4rem,9vw,8rem)]">
      <div className="mx-auto max-w-[90rem]">
        <SplitReveal as="h2" id="videos-title" className="portfolio-heading text-[clamp(2.6rem,min(6vw,10svh),6rem)] text-snow">
          {labels.videosTitle} <span className="text-accent">{labels.videosAccent}</span>
        </SplitReveal>
        <div className="mt-[clamp(2rem,5vw,4rem)] grid gap-x-[3vw] gap-y-12 md:grid-cols-2">
          {videos.map((video, i) => (
            <article key={`${video.title}-${i}`} data-video className={video.featured === "true" || videos.length === 1 ? "md:col-span-2" : ""}>
              <VideoPlayer url={video.url} title={video.title} thumbnail={video.thumbnail} />
              <div className="mt-5 flex items-start justify-between gap-5">
                <h3 className="font-display text-[clamp(1.3rem,2.2vw,2rem)] leading-tight font-bold tracking-[-0.035em] text-snow">{video.title}</h3>
                {video.category && <p className="shrink-0 pt-1 text-right text-sm text-muted">{video.category}</p>}
              </div>
              {video.description && <p className="mt-2 max-w-2xl leading-relaxed whitespace-pre-line text-muted">{video.description}</p>}
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
