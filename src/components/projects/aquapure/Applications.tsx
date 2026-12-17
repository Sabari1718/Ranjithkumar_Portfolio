"use client";

import Image from "next/image";
import { useRef } from "react";
import type { ImageAsset } from "@/types";
import { brandCase } from "@/lib/brand-case";
import { isExternal } from "@/lib/pictures";
import { useContent } from "@/components/ContentProvider";
import { gsap, useGSAP, MQ, queueRefresh } from "@/lib/gsap";
import { SplitReveal } from "@/components/animations/SplitReveal";

function Shot({
  image,
  label,
  sizes,
  className = "",
}: {
  image: ImageAsset | null;
  label: string;
  sizes: string;
  className?: string;
}) {
  const aquapure = brandCase(useContent());
  if (!image) return null;
  return (
    <figure className={className}>
      <div data-shot className="relative overflow-hidden rounded-2xl bg-[#EAF2F8]" style={{ aspectRatio: `${image.width} / ${image.height}` }}>
        <Image
          src={image.src} unoptimized={isExternal(image.src)}
          alt={`${aquapure.brand} ${label.toLowerCase()}`}
          fill
          sizes={sizes}
          className="object-cover"
          {...(image.blurDataURL ? { placeholder: "blur" as const, blurDataURL: image.blurDataURL } : {})}
        />
      </div>
      <figcaption className="eyebrow case-meta mt-3 flex justify-between text-muted">
        <span>{label}</span>
        <span>{aquapure.brand}</span>
      </figcaption>
    </figure>
  );
}

/**
 * Brand applications (Portfolio.pdf pages 7 and 10) with a short perspective reveal.
 */
export function Applications() {
  const aquapure = brandCase(useContent());

  const root = useRef<HTMLElement>(null);
  const img = aquapure.images;

  useGSAP(
    () => {
      queueRefresh();
      const mm = gsap.matchMedia();
      mm.add(MQ.motion, () => {
        gsap.utils.toArray<HTMLElement>("[data-shot]").forEach((shot) => {
          gsap.fromTo(
            shot,
            { rotationX: 9, y: 26, transformPerspective: 1200, transformOrigin: "50% 100%" },
            {
              rotationX: 0,
              y: 0,
              duration: 0.75,
              ease: "settle",
              scrollTrigger: { trigger: shot, start: "top 92%", toggleActions: "play none none none" },
            },
          );
        });
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <section ref={root} aria-labelledby="ap-apps" className="px-gutter py-[14vh]">
      <div className="mb-[8vh] flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="eyebrow case-meta text-muted">Brand applications</p>
          <SplitReveal as="h2" id="ap-apps" by="words" className="case-heading mt-3">
            {aquapure.applications.title} <span className="text-accent">{aquapure.applications.accent}</span>
          </SplitReveal>
        </div>
        <p className="case-body max-w-[30rem] text-ink/70">
          {aquapure.applications.text}
        </p>
      </div>

      <div className="space-y-[10vh]">
        <Shot image={img.stationery} label="Stationery" sizes="100vw" />

        <div className="grid grid-cols-1 items-start gap-[6vw] md:grid-cols-2">
          <Shot image={img.businessCards} label="Business cards" sizes="(min-width: 768px) 46vw, 100vw" />
          <Shot image={img.store} label="Retail store" sizes="(min-width: 768px) 46vw, 100vw" className="md:mt-[10vh]" />
        </div>

        <Shot image={img.van} label="Delivery van" sizes="(min-width: 768px) 70vw, 100vw" className="md:ml-auto md:w-[72%]" />

        <div className="grid grid-cols-2 items-start gap-[4vw] md:grid-cols-4">
          <Shot image={img.appIcon} label="App icon" sizes="(min-width: 768px) 22vw, 46vw" />
          <Shot image={img.instagram} label="Instagram" sizes="(min-width: 768px) 22vw, 46vw" />
          <Shot image={img.websiteLaptop} label="Website" sizes="(min-width: 768px) 46vw, 100vw" className="col-span-2 md:mt-[4vh]" />
        </div>

        <Shot image={img.websiteBrowser} label="Website — browser" sizes="(min-width: 768px) 80vw, 100vw" className="md:w-[80%]" />
      </div>
    </section>
  );
}
