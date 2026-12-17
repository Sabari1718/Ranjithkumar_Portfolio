"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef } from "react";
import { ArrowUpRight, PenTool } from "lucide-react";
import { gsap, useGSAP, MQ, queueRefresh } from "@/lib/gsap";
import { SplitReveal } from "@/components/animations/SplitReveal";
import { useContent } from "@/components/ContentProvider";
import { cmsIcons } from "@/lib/cms-icons";
import { lines } from "@/lib/content-fields";
import { picture, isExternal } from "@/lib/pictures";

/** Logos from the portfolio are drawn on white. */
const onWhite = (src: string) => src.startsWith("/images/logos/");

/**
 * Services: the heading holds still while the panels are dealt by the scroll. Each one
 * swings up from below, and the ones before it step back into the depth. On smaller
 * screens the panels stay in the page and tip upright as they arrive.
 */
export function Services() {
  const content = useContent();
  const labels = content.labels?.[0] ?? {};
  const heading = lines(labels.servicesTitle);
  const services = (content.services ?? []).map((service, i) => ({
    id: String(i + 1),
    number: String(i + 1).padStart(2, "0"),
    title: service.title,
    summary: service.summary,
    href: service.href,
    Icon: cmsIcons[service.icon] ?? PenTool,
    tags: lines(service.tags),
    image: picture(content, service.image),
    thumbs: lines(service.thumbs).slice(0, 3).flatMap((src) => picture(content, src) ?? []),
  }));
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const el = root.current;
      if (!el) return;
      queueRefresh();
      const cards = gsap.utils.toArray<HTMLElement>("[data-service-card]", el);
      const steps = gsap.utils.toArray<HTMLElement>("[data-service-step]", el);
      const mm = gsap.matchMedia();
      mm.add(`${MQ.motion} and ${MQ.desktop}`, () => {
        const stage = el.querySelector<HTMLElement>("[data-service-stage]");
        if (!stage || cards.length < 2) return;
        let active = -1;
        const mark = (next: number) => {
          if (next === active) return;
          active = next;
          cards.forEach((card, i) => {
            card.toggleAttribute("data-active", i === active);
            card.inert = i !== active;
          });
          steps.forEach((step, i) => step.toggleAttribute("data-active", i === active));
        };
        stage.dataset.stacked = "";
        mark(0);

        gsap.set(cards, { transformPerspective: 1300, transformOrigin: "50% 0%", filter: "brightness(1)" });
        const tl = gsap.timeline({
          defaults: { ease: "none", duration: 1 },
          scrollTrigger: {
            trigger: el.querySelector("[data-services-pin]"),
            start: "top top",
            end: () => `+=${window.innerHeight * 0.8 * (cards.length - 1)}`,
            pin: true,
            scrub: 0.5,
            onUpdate: (self) => mark(Math.round(self.progress * (cards.length - 1))),
          },
        });
        cards.forEach((card, i) => {
          if (i > 0) tl.fromTo(card, { y: window.innerHeight, z: 160, rotationX: -42, rotationZ: i % 2 ? 4 : -4 }, { y: 0, z: 0, rotationX: 0, rotationZ: 0, ease: "power2.out" }, i - 1);
          // each later panel pushes this one a step further back
          for (let k = i + 1; k < cards.length; k++) {
            const depth = k - i;
            tl.to(card, { z: -110 * depth, y: -34 * depth, filter: `brightness(${Math.max(0.35, 1 - depth * 0.3)})` }, k - 1);
          }
        });
        return () => {
          delete stage.dataset.stacked;
          cards.forEach((card) => {
            card.inert = false;
            card.removeAttribute("data-active");
          });
          steps.forEach((step) => step.removeAttribute("data-active"));
        };
      });
      mm.add(`${MQ.motion} and ${MQ.mobile}`, () => {
        cards.forEach((card) => {
          gsap.from(card, { rotationX: -28, z: -160, y: 60, transformPerspective: 1000, transformOrigin: "50% 100%", ease: "none", scrollTrigger: { trigger: card, start: "top bottom", end: "top 62%", scrub: true } });
        });
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <section ref={root} id="services" aria-labelledby="services-title" className="depth-scene relative isolate overflow-clip">
      <div
        data-services-pin
        className="relative grid min-h-[100svh] grid-cols-1 content-center gap-[5vh] px-gutter pt-[calc(var(--nav-h)+5vh)] pb-[7vh] lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:items-center motion-reduce:lg:items-start lg:gap-[6vw] lg:pt-[var(--nav-h)]"
      >
        <div className="motion-reduce:lg:sticky motion-reduce:lg:top-32">
          <p className="mb-5 text-sm text-muted">
            {labels.servicesLabel}
          </p>
          <SplitReveal as="h2" id="services-title" className="portfolio-heading text-[clamp(2.4rem,5.2vw,5.4rem)] text-snow">
            {heading.map((line, i) => (
              <span key={i}>
                {line} {i < heading.length - 1 && <br />}
              </span>
            ))}
            <span className="text-accent">{labels.servicesAccent}</span>
          </SplitReveal>
          <ol className="mt-[5vh] hidden max-w-[24rem] lg:block">
            {services.map((s) => (
              <li
                key={s.id}
                data-service-step
                className="group flex items-baseline gap-4 border-b border-line py-3 text-muted transition-colors duration-500 data-[active]:text-snow"
              >
                <span className="text-xs tabular-nums transition-colors duration-500 group-data-[active]:text-accent">{s.number}</span>
                <span className="font-display text-[1.05rem] font-semibold tracking-[-0.02em]">{s.title}</span>
                <span aria-hidden="true" className="ml-auto h-px w-0 bg-accent transition-[width] duration-700 ease-[var(--ease-settle)] group-data-[active]:w-10" />
              </li>
            ))}
          </ol>
        </div>

        <div
          data-service-stage
          className="relative flex flex-col gap-4 data-[stacked]:grid [&[data-stacked]>*]:[grid-area:1/1]"
        >
          {services.map((s) => {
            const { Icon } = s;
            return (
              <article
                key={s.id}
                data-service-card
                aria-labelledby={`service-${s.id}`}
                className="group flex flex-col rounded-[6px] border-t-2 border-line bg-surface p-6 shadow-[0_-24px_60px_-30px_rgb(0_0_0/0.8)] transition-[border-color] duration-500 data-[active]:border-accent sm:p-8 lg:min-h-[56svh] lg:p-10"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <span aria-hidden="true" className="flex size-10 items-center justify-center rounded-full bg-surface-raised text-accent">
                      <Icon className="size-[18px]" strokeWidth={1.75} />
                    </span>
                    <h3 id={`service-${s.id}`} className="font-display text-[clamp(1.5rem,3vw,2.9rem)] leading-none font-bold tracking-[-0.035em]">
                      {s.title}
                    </h3>
                  </div>
                  <span className="text-sm tabular-nums text-muted">{s.number}</span>
                </div>
                <p className="mt-4 max-w-[30rem] text-[0.95rem] leading-relaxed text-snow/75 group-data-[active]:text-snow/90">{s.summary}</p>
                {s.tags.length > 0 && <ul className="mt-5 flex flex-wrap gap-2" aria-label={`${s.title}: pieces`}>
                  {s.tags.map((t) => (
                    <li key={t} className="rounded-full border border-snow/20 px-3 py-1.5 text-[0.74rem] leading-none text-snow/85 group-data-[active]:border-snow/45">
                      {t}
                    </li>
                  ))}
                </ul>}
                <div className="mt-auto flex items-end justify-between gap-4 pt-8">
                  <div className="flex -space-x-3 [@media(max-height:640px)]:hidden">
                    {s.image ? (
                      <span className="relative block h-20 w-32 overflow-hidden rounded-[10px] bg-paper shadow-[0_10px_24px_-10px_rgb(0_0_0/0.9)] ring-2 ring-surface group-data-[active]:ring-accent sm:h-28 sm:w-44">
                        <Image src={s.image.src} unoptimized={isExternal(s.image.src)} alt="" fill sizes="176px" className="object-cover" />
                      </span>
                    ) : (
                      s.thumbs.map((image, i) => (
                        <span
                          key={`${image.src}-${i}`}
                          className={`relative block h-16 w-14 overflow-hidden rounded-[10px] shadow-[0_10px_24px_-10px_rgb(0_0_0/0.9)] ring-2 ring-surface group-data-[active]:ring-accent sm:h-20 sm:w-16 ${onWhite(image.src) ? "bg-white" : "bg-paper"}`}
                          style={{ rotate: `${(i - 1) * 6}deg` }}
                        >
                          <Image src={image.src} unoptimized={isExternal(image.src)} alt="" fill sizes="80px" className={onWhite(image.src) ? "object-contain p-1.5" : "object-cover"} />
                        </span>
                      ))
                    )}
                  </div>
                  {s.href && (
                    <Link href={s.href} data-cursor="link" className="group/v flex items-center gap-2 text-[0.85rem] font-medium">
                      <span className="link-underline">View work</span>
                      <ArrowUpRight className="size-4 transition-transform duration-500 group-hover/v:translate-x-0.5 group-hover/v:-translate-y-0.5" strokeWidth={1.75} />
                    </Link>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
