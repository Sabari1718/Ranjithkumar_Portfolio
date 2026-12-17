"use client";

import Image from "next/image";
import { useRef, useState, type KeyboardEvent } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { brandCase } from "@/lib/brand-case";
import { isExternal } from "@/lib/pictures";
import { useContent } from "@/components/ContentProvider";

const regions = {
  all: "inset(0%)",
  mark: "inset(0% 28.61% 31.59% 33.07%)",
  wordmark: "inset(73.46% 0% 7.39% 0%)",
  tagline: "inset(95.78% 4.82% 0% 10.11%)",
};

/** The part of the logo each step lights up. */
const focusOf: Record<string, keyof typeof regions> = { wordmark: "all", "negative-space": "mark", "water-drop": "mark", tagline: "tagline" };

export function Construction() {
  const aquapure = brandCase(useContent());
  const chapters: { id: string; title: string; kicker: string; text: string; focus: keyof typeof regions }[] = [
    ...aquapure.construction.map((step) => ({ ...step, focus: focusOf[step.id] ?? "all" })),
    { id: "type", title: aquapure.typeface.name, kicker: "The wordmark", text: aquapure.typeface.text, focus: "wordmark" },
  ];
  const [active, setActive] = useState(0);
  const tabs = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const chapter = chapters[active];
  const logo = aquapure.images.logo;

  function onTabKey(event: KeyboardEvent<HTMLButtonElement>) {
    const count = chapters.length;
    const destinations: Record<string, number> = {
      ArrowLeft: (active + count - 1) % count,
      ArrowRight: (active + 1) % count,
      Home: 0,
      End: count - 1,
    };
    const next = destinations[event.key];
    if (next === undefined) return;
    event.preventDefault();
    setActive(next);
    tabs.current?.querySelectorAll("button")[next]?.focus();
  }

  if (!logo) return null;

  return (
    <section aria-labelledby="ap-construction" className="bg-paper px-gutter py-[clamp(3rem,7vw,7rem)] text-snow">
      <div className="mx-auto max-w-[85rem]">
        <p className="eyebrow case-meta mb-3 text-accent">{aquapure.brand} identity</p>
        <h2 id="ap-construction" className="case-heading">Logo <span className="text-accent">construction</span></h2>
        <div ref={tabs} role="tablist" aria-labelledby="ap-construction" className="mt-6 flex flex-wrap gap-2 sm:mt-8">
          {chapters.map((step, index) => (
            <button
              key={step.id}
              id={`ap-tab-${step.id}`}
              type="button"
              role="tab"
              tabIndex={active === index ? 0 : -1}
              aria-selected={active === index}
              aria-controls="ap-construction-panel"
              onClick={() => setActive(index)}
              onKeyDown={onTabKey}
              className="flex items-center gap-2 rounded-full border border-accent/25 px-3 py-2 text-[0.8rem] font-semibold outline-offset-2 transition-colors hover:bg-accent/10 aria-selected:border-accent aria-selected:bg-accent aria-selected:text-night sm:px-4 sm:text-sm"
            >
              <span aria-hidden="true" className="tabular-nums opacity-75">{String(index + 1).padStart(2, "0")}</span>
              {step.title}
            </button>
          ))}
        </div>

        <div id="ap-construction-panel" role="tabpanel" tabIndex={0} aria-labelledby={`ap-tab-${chapter.id}`} className="mt-6 grid overflow-hidden rounded-3xl border border-accent/15 bg-surface md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
          <div className="relative grid min-h-52 place-items-center overflow-hidden bg-[#dcebf6] bg-[radial-gradient(ellipse_at_center,white,transparent_72%)] p-6 sm:p-8">
            <div className="relative w-full max-w-[min(35rem,52svh)]" style={{ aspectRatio: `${logo.width} / ${logo.height}` }}>
              <motion.div animate={{ opacity: chapter.focus === "all" ? 1 : 0.18 }} transition={{ duration: reduce ? 0 : 0.35 }} className="absolute inset-0">
                <Image src={logo.src} unoptimized={isExternal(logo.src)} alt={`${aquapure.brand} logo, wordmark and tagline`} fill sizes="(min-width: 768px) 43vw, 80vw" className="object-contain" />
              </motion.div>
              <motion.div
                initial={false}
                animate={{ clipPath: regions[chapter.focus], opacity: chapter.focus === "all" ? 0 : 1 }}
                transition={{ duration: reduce ? 0 : 0.46, ease: [0.22, 1, 0.36, 1] }}
                className="pointer-events-none absolute inset-0"
                aria-hidden="true"
              >
                <Image src={logo.src} unoptimized={isExternal(logo.src)} alt="" fill sizes="(min-width: 768px) 43vw, 80vw" className="object-contain" />
              </motion.div>
            </div>
          </div>

          <div className="grid min-h-56 content-center p-5 sm:p-9">
            <AnimatePresence initial={false} mode="wait">
              <motion.div key={chapter.id} initial={{ opacity: reduce ? 1 : 0, y: reduce ? 0 : 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: reduce ? 1 : 0, y: reduce ? 0 : -8 }} transition={{ duration: reduce ? 0 : 0.22 }}>
                <p className="eyebrow case-meta mb-3 text-accent">{chapter.kicker}</p>
                <h3 className="case-subheading">{chapter.title}</h3>
                <p className="case-body mt-3 max-w-md text-muted">{chapter.text}</p>
                {chapter.id === "type" && <ul className="mt-4 flex flex-wrap gap-2">
                  {aquapure.typeface.qualities.map((quality) => <li key={quality} className="rounded-full border border-accent/25 px-3 py-1 text-[0.8rem] text-accent">{quality}</li>)}
                </ul>}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}
