"use client";

import Image from "next/image";
import { useRef } from "react";
import { Clock, Landmark } from "lucide-react";
import { motion, useReducedMotion, type MotionStyle } from "motion/react";

import { gsap, useGSAP, MQ, queueRefresh, ScrollTrigger } from "@/lib/gsap";
import { useCurrentMonth } from "@/hooks";
import { employmentMonths, formatDuration } from "@/lib/duration";
import { NavLink } from "@/components/layout/NavLink";
import { SplitReveal } from "@/components/animations/SplitReveal";
import { useContent } from "@/components/ContentProvider";
import { lines, type Values } from "@/lib/content-fields";
import { picture, isExternal } from "@/lib/pictures";
import { sections } from "@/lib/sections";

const section = "scroll-mt-[calc(var(--nav-h)+1rem)]";
const entry = "career-entry relative grid gap-x-[5vw] gap-y-6 pl-8 sm:pl-14 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]";
const title = "portfolio-heading text-[clamp(2.4rem,5vw,5rem)] text-snow";
const node = "career-node absolute top-[0.9rem] left-0 size-[11px] rounded-full bg-muted ring-8 ring-paper lg:top-[1.6rem]";

/** Experience and education on one line that draws itself with the scroll. */
export function Career() {
  const content = useContent();
  const labels = content.labels?.[0] ?? {};
  const { shows } = sections(content);
  const jobs = shows("experience") ? (content.experience ?? []) : [];
  const degrees = shows("education") ? (content.education ?? []) : [];
  const root = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const currentMonth = useCurrentMonth();
  useGSAP(
    () => {
      queueRefresh();
      const mm = gsap.matchMedia();
      mm.add(MQ.motion, () => {
        gsap.fromTo("[data-career-line]", { scaleY: 0 }, { scaleY: 1, ease: "none", scrollTrigger: { trigger: root.current, start: "top 65%", end: "bottom 65%", scrub: 0.6 } });
        gsap.utils.toArray<HTMLElement>(".career-entry", root.current).forEach((el) => {
          gsap.from(el.querySelectorAll("[data-career-item]"), {
            x: 70,
            opacity: 0,
            duration: 1.1,
            stagger: 0.09,
            scrollTrigger: { trigger: el, start: "top 68%", toggleActions: "play none none none" },
          });
          const badge = el.querySelector("[data-duration]");
          if (badge) {
            gsap
              .timeline({ delay: 0.2, scrollTrigger: { trigger: el, start: "top 68%", toggleActions: "play none none none" } })
              .from(badge, { y: 12, opacity: 0, duration: 0.45, clearProps: "transform,opacity" })
              .from(badge.children, { opacity: 0, x: -6, duration: 0.35, stagger: 0.08, clearProps: "transform,opacity" }, 0.1);
          }
          ScrollTrigger.create({ trigger: el, start: "top 65%", end: "bottom 45%", toggleClass: "is-active" });
        });
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <div className="overflow-hidden border-t border-line px-gutter py-[clamp(5rem,11vw,10rem)]">
      <div ref={root} className="relative mx-auto max-w-[90rem] space-y-[clamp(5rem,11vw,10rem)]">
        <span aria-hidden="true" className="absolute inset-y-0 left-[5px] w-px bg-line">
          <span data-career-line className="block h-full w-full origin-top bg-accent" />
        </span>

        {jobs.length > 0 && <section id="experience" aria-labelledby="experience-title" className={`${section} space-y-[clamp(3rem,6vw,5.5rem)]`}>
          {jobs.map((job, i) => {
            const current = job.end === "Present";
            return (
              <div key={`${job.company}-${i}`} className={entry}>
                <span aria-hidden="true" className={`${node} ${i > 0 ? "lg:!top-[0.9rem]" : ""} ${current ? "!bg-accent" : ""}`} />
                <div>
                  {i === 0 && <SplitReveal as="h2" id="experience-title" by="chars" className={`${title} mb-6`}>{labels.experienceTitle}</SplitReveal>}
                  <SplitReveal as="p" by="words" className="font-display text-[clamp(1.15rem,1.7vw,1.6rem)] leading-snug font-semibold tracking-[-0.03em] text-accent">
                    {job.start} – {job.end}
                  </SplitReveal>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    {current && (
                      <p data-career-item className="inline-flex items-center gap-2 rounded-full border border-accent/30 px-3 py-1 text-xs font-medium text-snow/85">
                        <span aria-hidden="true" className="size-1.5 rounded-full bg-accent motion-safe:animate-pulse" />
                        Currently here
                      </p>
                    )}
                    {job.employmentType && <p data-career-item className="rounded-full border border-line px-3 py-1 text-xs font-medium text-muted">{job.employmentType}</p>}
                    <p data-duration className="group/time inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-2.5 py-1 text-xs font-medium text-muted transition-colors duration-300 hover:border-accent/40 hover:text-accent">
                      <Clock size={12} aria-hidden="true" className="shrink-0 text-accent transition-[rotate] duration-500 ease-[var(--ease-settle)] motion-safe:group-hover/time:rotate-90" />
                      <span className="sr-only">Duration: </span>
                      <span>{formatDuration(employmentMonths(job.start, job.end, currentMonth))}</span>
                    </p>
                  </div>
                </div>
                <div className={i === 0 ? "lg:pt-3" : ""}>
                  <div data-career-item className="flex items-center gap-4">
                    <Logo src={job.logo} />
                    <h3 className="font-display text-[clamp(1.5rem,2.6vw,2.4rem)] leading-[1.1] font-bold tracking-[-0.04em] text-snow">{job.company}</h3>
                  </div>
                  <p data-career-item className="mt-2 font-medium text-snow/85">{job.role}</p>
                  {job.description && <p data-career-item className="mt-4 max-w-2xl leading-relaxed whitespace-pre-line text-snow/75">{job.description}</p>}
                  <ul className="mt-5 max-w-2xl space-y-2.5">
                    {lines(job.duties).map((duty) => (
                      <li key={duty} data-career-item className="flex gap-3 leading-relaxed text-muted">
                        <span aria-hidden="true" className="mt-[0.72em] h-px w-3 shrink-0 bg-accent/70" />
                        {duty}
                      </li>
                    ))}
                  </ul>
                  {i === jobs.length - 1 && labels.projectsLink && (
                    <p data-career-item className="mt-8">
                      <NavLink href="/work" className="link-underline pb-1 text-sm font-semibold text-accent">{labels.projectsLink}</NavLink>
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </section>}

        {degrees.map((degree, i) => (
          <Degree key={i} degree={degree} first={i === 0} heading={labels.educationTitle} reduce={Boolean(reduce)} />
        ))}
      </div>
    </div>
  );
}

/** A company or college logo, on the tile used across the site. */
function Logo({ src }: { src?: string }) {
  const logo = picture(useContent(), src);
  if (!logo) return null;
  return (
    <span className="relative size-12 shrink-0 overflow-hidden rounded-xl border border-line bg-surface sm:size-14">
      <Image src={logo.src} unoptimized={isExternal(logo.src)} alt="" fill sizes="56px" className="object-contain p-1.5" />
    </span>
  );
}

function Degree({ degree, first, heading, reduce }: { degree: Values; first: boolean; heading: string; reduce: boolean }) {
  const photo = picture(useContent(), degree.photo);
  const percent = degree.scoreType === "percent";
  const score = Number(degree.score);
  const fill = `${(score / (percent ? 100 : 10)) * 360}deg`;
  const years = degree.endYear ? (degree.endYear === degree.startYear ? degree.endYear : `${degree.startYear} – ${degree.endYear}`) : `${degree.startYear} – Present`;
  return (
    <section id={first ? "education" : undefined} aria-label={`${heading}: ${degree.degree}`} className={`${section} ${entry}`}>
      <span aria-hidden="true" className={first ? node : `${node} lg:!top-[0.9rem]`} />
      <div>
        {first && (
          <SplitReveal as="h2" id="education-title" by="chars" className={title}>
            {heading}
          </SplitReveal>
        )}
        <dl className={first ? "mt-6" : ""}>
          <dt className="text-sm text-muted">Duration</dt>
          <dd>
            <SplitReveal by="chars" stagger={0.06} className="mt-1 font-display text-[clamp(1.5rem,2.6vw,2.4rem)] font-semibold tracking-[-0.03em] text-accent">
              {years}
            </SplitReveal>
          </dd>
        </dl>
      </div>
      <div className={`grid items-center gap-8 sm:grid-cols-[minmax(0,1fr)_auto] ${first ? "lg:pt-3" : ""}`}>
        <div>
          <h3 data-career-item className="font-display text-[clamp(1.5rem,3vw,2.8rem)] leading-[1.08] font-bold tracking-[-0.045em] text-snow">{degree.degree}</h3>
          {degree.specialization && <p data-career-item className="mt-2 font-medium text-snow/85">{degree.specialization}</p>}
          <div data-career-item className="mt-4 flex items-center gap-3 text-muted">
            {degree.logo ? <Logo src={degree.logo} /> : <Landmark size={18} aria-hidden="true" className="shrink-0" />}
            {degree.college}
          </div>
          {degree.description && <p data-career-item className="mt-4 max-w-2xl leading-relaxed whitespace-pre-line text-muted">{degree.description}</p>}
        </div>
        {score > 0 && (
          <motion.div
            initial={false}
            whileInView={reduce ? undefined : { "--cgpa-fill": ["0deg", fill] }}
            viewport={{ once: true, amount: 0.6 }}
            transition={{ duration: 1.35, ease: [0.2, 0.75, 0.25, 1] }}
            style={{ "--cgpa-fill": fill, backgroundImage: "conic-gradient(var(--color-accent) var(--cgpa-fill), var(--color-line) 0)" } as MotionStyle}
            className="grid size-28 shrink-0 place-items-center rounded-full p-[3px] sm:size-36"
          >
            <div className="grid size-full content-center rounded-full bg-paper text-center">
              <span className="portfolio-heading text-3xl text-snow sm:text-4xl">{percent ? `${degree.score}%` : Number.isInteger(score) ? score.toFixed(1) : degree.score}</span>
              <span className="mt-1.5 text-xs text-muted">{percent ? "Percentage" : "CGPA / 10"}</span>
            </div>
          </motion.div>
        )}
        {photo && (
          <div data-career-item className="relative aspect-[16/9] w-full max-w-2xl overflow-hidden rounded-2xl border border-line bg-surface sm:col-span-2">
            <Image src={photo.src} unoptimized={isExternal(photo.src)} alt={degree.college} fill sizes="(min-width: 1024px) 42rem, 90vw" className="object-cover" {...(photo.blurDataURL ? { placeholder: "blur" as const, blurDataURL: photo.blurDataURL } : {})} />
          </div>
        )}
      </div>
    </section>
  );
}
