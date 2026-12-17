"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { SplitReveal } from "@/components/animations/SplitReveal";
import { useContent } from "@/components/ContentProvider";
import { gsap, useGSAP, MQ, queueRefresh } from "@/lib/gsap";
import { lines, linkList, pairs, type Values } from "@/lib/content-fields";
import { picture, isExternal } from "@/lib/pictures";
import { Lightbox, type LightboxItem } from "./Lightbox";
import { VideoPlayer } from "./VideoPlayer";

/** Everything written about a project in the admin: wide image, text, details, gallery, videos and links. Empty parts are left out. */
export function ProjectStory({ project }: { project: Values }) {
  const content = useContent();
  const root = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState<number | null>(null);

  const wide = picture(content, project.heroImage);
  const objectives = lines(project.objectives);
  const tools = lines(project.tools);
  const videos = lines(project.videos);
  const links = linkList(project.links);
  const gallery = lines(project.gallery).flatMap((src) => picture(content, src) ?? []);
  const items: LightboxItem[] = gallery.map((image, i) => ({ key: `${image.src}-${i}`, image, alt: `${project.title}, image ${i + 1}`, title: project.title, caption: project.category }));
  const details = [
    { label: "Target audience", value: project.audience },
    { label: "Logo style", value: project.logoStyle },
    { label: "Brand personality", value: project.personality },
    { label: "Core values", value: project.values },
    { label: "Packaging", value: project.packaging },
    ...pairs(project.customFields),
  ].filter((d) => d.value);
  const written = project.description || project.overview || objectives.length > 0;
  const facts = details.length > 0 || tools.length > 0 || links.length > 0;

  useGSAP(
    () => {
      queueRefresh();
      const mm = gsap.matchMedia();
      mm.add(MQ.motion, () => {
        gsap.utils.toArray<HTMLElement>("[data-story-item]", root.current).forEach((item) => {
          gsap.from(item, { y: 36, opacity: 0, duration: 0.8, ease: "settle", clearProps: "transform,opacity", scrollTrigger: { trigger: item, start: "top 92%", toggleActions: "play none none none" } });
        });
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  if (!wide && !written && !facts && !gallery.length && !videos.length) return null;

  return (
    <div ref={root}>
      {wide && (
        <div className="px-gutter pt-[8vh]">
          <div data-story-item className="relative mx-auto max-w-[90rem] overflow-hidden rounded-[clamp(0.8rem,2vw,1.6rem)] bg-surface" style={{ aspectRatio: `${wide.width} / ${wide.height}` }}>
            <Image src={wide.src} unoptimized={isExternal(wide.src)} alt={`${project.title}, main image`} fill sizes="94vw" className="object-cover" {...(wide.blurDataURL ? { placeholder: "blur" as const, blurDataURL: wide.blurDataURL } : {})} />
          </div>
        </div>
      )}

      {(written || facts) && (
        <section aria-label="About the project" className={`mx-auto grid max-w-[90rem] gap-x-[6vw] gap-y-12 px-gutter py-[10vh] ${written && facts ? "lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]" : ""}`}>
          {written && (
            <div className="space-y-10">
              {project.description && <SplitReveal as="p" className="case-body max-w-[42rem] whitespace-pre-line text-snow/85">{project.description}</SplitReveal>}
              {project.overview && (
                <div data-story-item>
                  <h2 className="case-heading">Overview</h2>
                  <p className="case-body mt-4 max-w-[42rem] whitespace-pre-line text-muted">{project.overview}</p>
                </div>
              )}
              {objectives.length > 0 && (
                <div data-story-item>
                  <h2 className="case-heading">Design objectives</h2>
                  <ul className="mt-4 max-w-[42rem] space-y-2.5">
                    {objectives.map((objective, i) => (
                      <li key={i} className="case-body flex gap-3 text-muted">
                        <span aria-hidden="true" className="mt-[0.85em] h-px w-3 shrink-0 bg-accent/70" />
                        {objective}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
          {facts && (
            <div data-story-item className="space-y-8">
              {details.length > 0 && (
                <dl className="border-t border-line">
                  {details.map((d, i) => (
                    <div key={i} className="grid grid-cols-[9.5rem_1fr] gap-4 border-b border-line py-4 sm:grid-cols-[11rem_1fr]">
                      <dt className="case-label">{d.label}</dt>
                      <dd className="case-value text-ink/75">{d.value}</dd>
                    </div>
                  ))}
                </dl>
              )}
              {tools.length > 0 && (
                <div>
                  <h2 className="eyebrow case-meta text-muted">Tools</h2>
                  <ul className="mt-3 flex flex-wrap gap-2">
                    {tools.map((tool, i) => (
                      <li key={i} className="rounded-full border border-accent/25 px-3 py-1 text-[0.85rem] text-accent">{tool}</li>
                    ))}
                  </ul>
                </div>
              )}
              {links.length > 0 && (
                <ul className="flex flex-wrap gap-x-6 gap-y-3">
                  {links.map((link, i) => (
                    <li key={i}>
                      <a href={link.href} {...(isExternal(link.href) ? { target: "_blank", rel: "noreferrer" } : {})} data-cursor="link" className="group flex items-center gap-2 font-medium text-snow transition-colors hover:text-accent">
                        <span className="link-underline pb-0.5">{link.label}</span>
                        <ArrowUpRight size={16} aria-hidden="true" />
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </section>
      )}

      {videos.length > 0 && (
        <section aria-label="Videos" className="mx-auto max-w-[90rem] px-gutter py-[6vh]">
          <div className={`grid gap-6 ${videos.length > 1 ? "md:grid-cols-2" : ""}`}>
            {videos.map((url, i) => (
              <div key={`${url}-${i}`} data-story-item>
                <VideoPlayer url={url} title={videos.length > 1 ? `${project.title}, video ${i + 1}` : project.title} />
              </div>
            ))}
          </div>
        </section>
      )}

      {gallery.length > 0 && (
        <section aria-labelledby="project-gallery" className="mx-auto max-w-[90rem] px-gutter pt-[6vh] pb-[12vh]">
          <header className="mb-[4vh] flex items-end justify-between gap-6">
            <h2 id="project-gallery" className="case-heading">{project.galleryTitle || "Gallery"}</h2>
            <p className="eyebrow case-meta text-muted tabular-nums">{String(gallery.length).padStart(2, "0")} {gallery.length === 1 ? "image" : "images"}</p>
          </header>
          <div className="gap-4 sm:columns-2 lg:columns-3">
            {gallery.map((image, i) => (
              <button key={`${image.src}-${i}`} type="button" data-story-item onClick={() => setOpen(i)} data-cursor="play" aria-label={`Image ${i + 1}, open fullscreen`} className="group mb-4 block w-full break-inside-avoid overflow-hidden rounded-xl bg-surface">
                <Image
                  src={image.src}
                  unoptimized={isExternal(image.src)}
                  alt={items[i].alt}
                  width={image.width}
                  height={image.height}
                  sizes="(min-width: 1024px) 31vw, (min-width: 640px) 46vw, 94vw"
                  className="h-auto w-full transition-transform duration-[1.1s] ease-[var(--ease-settle)] group-hover:scale-[1.04]"
                  {...(image.blurDataURL ? { placeholder: "blur" as const, blurDataURL: image.blurDataURL } : {})}
                />
              </button>
            ))}
          </div>
          <Lightbox items={items} index={open} onChange={setOpen} onClose={() => setOpen(null)} tone="dark" zoomable />
        </section>
      )}
    </div>
  );
}
