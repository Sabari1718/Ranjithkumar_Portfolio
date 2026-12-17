import type { Project } from "@/types";
import { SplitReveal } from "@/components/animations/SplitReveal";
import { BackToWorks } from "./BackToWorks";
import { HeroDetails } from "./HeroDetails";
import { WorkCover, coverAspect, coverSizes, isTall } from "./WorkCover";

/**
 * Opening of a project page, on the project's own colour. The cover is where the
 * artwork lands at the end of the opening transition (data-project-cover); the title
 * then rises letter by letter and the details follow.
 */
export function ProjectHero({ project, total, meta = [] }: { project: Project; total: number; meta?: { label: string; value: string }[] }) {
  const tall = isTall(project);
  return (
    <header
      className="project-masthead relative isolate px-gutter pt-[calc(var(--nav-h)+4vh)] pb-[9vh] text-snow lg:pt-[calc(var(--nav-h)+6vh)]"
      style={{ backgroundImage: `radial-gradient(ellipse at 78% 72%, var(--accent-haze), transparent 62%)` }}
    >
      <HeroDetails className="flex items-center justify-between border-b border-snow/15 pb-4">
        <BackToWorks />
        <p className="eyebrow case-meta tabular-nums opacity-70">
          {project.number} / {String(total).padStart(2, "0")}
        </p>
      </HeroDetails>

      <div className="mt-[7vh] grid grid-cols-1 items-end gap-10 lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-[5vw]">
        <div className="min-w-0">
          <HeroDetails>
            <p className="eyebrow case-meta mb-5 flex items-center gap-3 opacity-75">
              <span aria-hidden="true" className="inline-block size-2 rounded-full bg-accent" />
              {[project.category, project.subtitle].filter(Boolean).join(" — ")}
            </p>
          </HeroDetails>
          <SplitReveal as="h1" by="chars" onScroll={false} hold duration={0.42} stagger={{ amount: 0.1 }} className="case-title text-snow">
            {project.title}
          </SplitReveal>
          <SplitReveal as="p" onScroll={false} hold delay={0.06} duration={0.4} stagger={0.04} className="case-body mt-6 max-w-[34rem] opacity-80">
            {project.summary}
          </SplitReveal>
          {meta.length > 0 && (
            <HeroDetails stagger className="mt-9 flex flex-wrap gap-x-10 gap-y-4">
              {meta.map((m) => (
                <dl key={m.label}>
                  <dt className="eyebrow case-meta opacity-60">{m.label}</dt>
                  <dd className="case-value mt-1 font-medium">{m.value}</dd>
                </dl>
              ))}
            </HeroDetails>
          )}
        </div>
        <div
          data-project-cover={project.slug}
          className={`relative overflow-hidden rounded-[clamp(0.8rem,2vw,1.6rem)] ring-1 ring-snow/20 shadow-[0_40px_80px_-30px_rgba(0,0,0,0.8)] ${tall ? "w-full sm:w-[62vw] lg:w-[min(32vw,54svh)]" : "w-full lg:w-[44vw]"}`}
          style={{ aspectRatio: coverAspect(project) }}
        >
          <WorkCover project={project} sizes={coverSizes(project)} eager />
        </div>
      </div>
    </header>
  );
}
