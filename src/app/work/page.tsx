import type { Metadata } from "next";
import { ViewTransition } from "react";
import { SplitReveal } from "@/components/animations/SplitReveal";
import { Library } from "@/components/sections/Library";
import { PortfolioDetails } from "@/components/sections/PortfolioDetails";
import { WorkChapter } from "@/components/works/WorkChapter";
import { WorksIntro } from "@/components/works/WorksIntro";
import { projectList } from "@/lib/project-list";
import { getContent } from "@/lib/published";

export async function generateMetadata(): Promise<Metadata> {
  const labels = (await getContent()).labels?.[0];
  return { title: `${labels?.worksTitle ?? "Work"} ${labels?.worksAccent ?? ""}`.trim(), description: labels?.worksText, alternates: { canonical: "/work" } };
}

/** The works page: the opening, one chapter per project, then every piece in the library. */
export default async function WorkPage() {
  const content = await getContent();
  const labels = content.labels?.[0] ?? {};
  const projects = projectList(content);
  return (
    <ViewTransition enter={{ page: "page", default: "none" }} exit={{ page: "page", default: "none" }} default="none">
      <main id="main" tabIndex={-1} data-works-page>
        <WorksIntro />
        <section id="work" aria-label="Projects">
          {projects.map((project, i) => (
            <WorkChapter key={project.slug} project={project} index={i} />
          ))}
        </section>
        {projects.some((p) => p.count > 0) && (
          <section aria-labelledby="library-title" className="border-t border-line pt-[12vh] pb-[14vh]">
            <div className="px-gutter">
              <p className="eyebrow mb-5 flex items-center gap-3 text-muted">
                <span aria-hidden="true" className="inline-block size-2 rounded-full bg-accent" />
                {labels.libraryLabel}
              </p>
              <SplitReveal as="h2" id="library-title" by="chars" className="portfolio-heading text-[clamp(2.8rem,8vw,8rem)] text-snow">
                {labels.libraryTitle} <span className="text-accent">{labels.libraryAccent}</span>
              </SplitReveal>
            </div>
            <Library />
          </section>
        )}
        <PortfolioDetails />
      </main>
    </ViewTransition>
  );
}
