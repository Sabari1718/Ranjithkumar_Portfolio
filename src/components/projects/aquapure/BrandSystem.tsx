"use client";

import Image from "next/image";
import { Cinzel } from "next/font/google";
import { useRef, useState } from "react";
import { Check, Copy } from "lucide-react";
import { brandCase } from "@/lib/brand-case";
import { isExternal } from "@/lib/pictures";
import { useContent } from "@/components/ContentProvider";
import { gsap, useGSAP, MQ } from "@/lib/gsap";
import { SplitReveal } from "@/components/animations/SplitReveal";

// The brand typeface named in the portfolio, used for the live specimen only.
// Used well below the fold: no preload, so it does not compete with the first screen.
const cinzel = Cinzel({ subsets: ["latin"], weight: "700", display: "swap", preload: false });

/** Typeface specimen, colour palette (click to copy) and logo variations. */
export function BrandSystem() {
  const aquapure = brandCase(useContent());

  const root = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState<string | null>(null);

  async function copy(hex: string) {
    try {
      await navigator.clipboard.writeText(hex);
      setCopied(hex);
      window.setTimeout(() => setCopied((c) => (c === hex ? null : c)), 1600);
    } catch {
      setCopied(null);
    }
  }

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MQ.motion, () => {
        gsap.from("[data-swatch]", {
          scaleY: 0,
          transformOrigin: "50% 100%",
          duration: 1.2,
          stagger: 0.1,
          ease: "cine",
          scrollTrigger: { trigger: "[data-palette]", start: "top 80%", toggleActions: "play none none none" },
        });
        gsap.from("[data-glyph]", {
          yPercent: 60,
          rotationX: -60,
          opacity: 0,
          duration: 1.4,
          ease: "settle",
          scrollTrigger: { trigger: "[data-glyph]", start: "top 85%", toggleActions: "play none none none" },
        });
        gsap.utils.toArray<HTMLElement>("[data-variant]").forEach((el, i) => {
          gsap.from(el, {
            rotationY: i % 2 ? -35 : 35,
            rotationX: 12,
            z: -200,
            opacity: 0,
            duration: 1.4,
            ease: "settle",
            scrollTrigger: { trigger: el, start: "top 88%", toggleActions: "play none none none" },
          });
        });
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <div ref={root}>
      {/* Typography */}
      <section aria-labelledby="ap-type" className="bg-surface px-gutter py-[14vh] text-snow">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-[6vw]">
          <div>
            <p className="eyebrow case-meta text-snow/60">Typography</p>
            <h2 id="ap-type" className={`${cinzel.className} mt-3 text-[clamp(1.5rem,1.25rem+0.8vw,2rem)] leading-tight`}>
              {aquapure.typeface.name}
            </h2>
            <p className="case-body mt-4 max-w-[28rem] text-snow/75">{aquapure.typeface.text}</p>
            <ul className="mt-6 flex flex-wrap gap-2">
              {aquapure.typeface.qualities.map((q) => (
                <li key={q} className="border border-snow/25 px-3 py-1.5 text-[0.875rem]">
                  {q}
                </li>
              ))}
            </ul>
          </div>
          <div className="[perspective:900px]">
            <p data-glyph aria-hidden="true" className={`${cinzel.className} text-[clamp(7rem,22vw,20rem)] leading-[0.8]`}>
              Aa
            </p>
            <p className={`${cinzel.className} mt-8 text-[clamp(1.1rem,2vw,1.7rem)] leading-[1.7] tracking-[0.04em] text-snow/85`}>
              {aquapure.typeface.alphabet}
            </p>
            <p className={`${cinzel.className} mt-6 text-[clamp(1rem,1.6vw,1.3rem)] tracking-[0.35em] text-accent`}>
              {aquapure.tagline.toUpperCase()}
            </p>
          </div>
        </div>
      </section>

      {/* Colour palette */}
      <section aria-labelledby="ap-colour" className="px-gutter py-[14vh]">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="eyebrow case-meta text-muted">Colour palette</p>
            <SplitReveal as="h2" id="ap-colour" by="chars" className="case-heading mt-3">
              {aquapure.colorMeaning.title}
            </SplitReveal>
          </div>
          <ul className="flex max-w-[30rem] flex-wrap gap-x-5 gap-y-1 case-value text-ink/75">
            {aquapure.colorMeaning.values.map((v) => (
              <li key={v} className="flex items-center gap-2">
                <span aria-hidden="true" className="size-1.5 bg-accent" />
                {v}
              </li>
            ))}
          </ul>
        </div>
        <div data-palette className="flex h-[62svh] min-h-[22rem] flex-col gap-1 sm:flex-row">
          {aquapure.palette.map((c, i) => (
            <button
              key={c.hex}
              type="button"
              data-swatch
              onClick={() => copy(c.hex)}
              className="group relative flex flex-1 flex-col justify-between border border-ink/10 p-5 text-left transition-[flex-grow] duration-700 ease-[var(--ease-settle)] hover:flex-[1.6] focus-visible:flex-[1.6]"
              style={{ background: c.hex, color: c.ink }}
              aria-label={`Copy ${c.hex}`}
              data-cursor="hover"
            >
              <span className="eyebrow opacity-70">0{i + 1}</span>
              <span className="flex items-end justify-between gap-3">
                <span className="case-subheading">{c.hex}</span>
                <span className="flex items-center gap-1.5 text-[0.75rem] opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100" aria-hidden="true">
                  {copied === c.hex ? (
                    <>
                      <Check className="size-3.5" /> Copied
                    </>
                  ) : (
                    <>
                      <Copy className="size-3.5" /> Copy
                    </>
                  )}
                </span>
              </span>
            </button>
          ))}
        </div>
        <p className="sr-only" aria-live="polite">
          {copied ? `${copied} copied to clipboard` : ""}
        </p>
      </section>

      {/* Logo variations */}
      <section aria-labelledby="ap-variants" className="px-gutter pb-[14vh]">
        <p className="eyebrow case-meta mb-4 text-muted">Logo variations</p>
        <h2 id="ap-variants" className="sr-only">
          Logo variations
        </h2>
        <div className="grid grid-cols-1 gap-1 [perspective:1400px] sm:grid-cols-2">
          {aquapure.variants.map(
            (v) =>
              v.image && (
                <figure key={v.label} data-variant className="relative overflow-hidden" style={{ aspectRatio: "2.25 / 1" }}>
                  <Image src={v.image.src} unoptimized={isExternal(v.image.src)} alt={`${aquapure.brand} logo ${v.label.toLowerCase()}`} fill sizes="(min-width: 640px) 50vw, 100vw" className="object-cover" />
                  <figcaption className="eyebrow absolute bottom-3 left-3 text-[0.75rem] mix-blend-difference text-white">{v.label}</figcaption>
                </figure>
              ),
          )}
        </div>
      </section>
    </div>
  );
}
