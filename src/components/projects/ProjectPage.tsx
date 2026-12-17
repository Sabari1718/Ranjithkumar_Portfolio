import { ViewTransition, type ReactNode } from "react";
import { PortfolioDetails } from "@/components/sections/PortfolioDetails";
import { Deferred } from "./Deferred";
import { NextProject } from "./NextProject";

/** Shared frame of a project page: the opening first, then its content and the next project. */
export function ProjectPage({ slug, hero, children }: { slug: string; hero: ReactNode; children: ReactNode }) {
  return (
    <ViewTransition enter={{ page: "page", default: "none" }} exit={{ page: "page", default: "none" }} default="none">
      <main id="main" tabIndex={-1} data-project-page={slug}>
        {hero}
        <Deferred>{children}</Deferred>
        <Deferred step={1}>
          <NextProject slug={slug} />
          <PortfolioDetails />
        </Deferred>
      </main>
    </ViewTransition>
  );
}
