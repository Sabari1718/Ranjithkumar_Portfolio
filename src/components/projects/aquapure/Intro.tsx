"use client";
import { brandCase } from "@/lib/brand-case";
import { useContent } from "@/components/ContentProvider";
import { SplitReveal } from "@/components/animations/SplitReveal";

/** Brand introduction and key features (Portfolio.pdf, page 7). */
export function Intro() {
  const aquapure = brandCase(useContent());

  return (
    <section aria-labelledby="ap-intro" className="grid grid-cols-1 gap-[8vh] px-gutter py-[12vh] lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-[6vw]">
      <div>
        <p className="eyebrow case-meta mb-5 text-muted">The brand</p>
        <h2 id="ap-intro" className="sr-only">
          About {aquapure.brand}
        </h2>
        <SplitReveal as="p" className="case-body max-w-[42rem] text-snow/85">
          {aquapure.intro}
        </SplitReveal>
      </div>
      <div>
        <p className="eyebrow case-meta mb-5 text-muted">Key features</p>
        <dl className="border-t border-line">
          {aquapure.features.map((f) => (
            <div key={f.label} className="grid grid-cols-[9.5rem_1fr] gap-4 border-b border-line py-4 sm:grid-cols-[11rem_1fr]">
              <dt className="case-label">{f.label}</dt>
              <dd className="case-value text-ink/75">{f.value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
