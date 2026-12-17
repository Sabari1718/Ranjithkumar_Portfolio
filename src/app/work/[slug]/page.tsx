import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Applications } from "@/components/projects/aquapure/Applications";
import { BrandSystem } from "@/components/projects/aquapure/BrandSystem";
import { Construction } from "@/components/projects/aquapure/Construction";
import { Intro } from "@/components/projects/aquapure/Intro";
import { LogoFolio } from "@/components/projects/LogoFolio";
import { PackagingShowcase } from "@/components/projects/PackagingShowcase";
import { PosterWall } from "@/components/projects/PosterWall";
import { ProjectHero } from "@/components/projects/ProjectHero";
import { ProjectPage } from "@/components/projects/ProjectPage";
import { ProjectStory } from "@/components/projects/ProjectStory";
import { projectFacts, projectList } from "@/lib/project-list";
import { getContent, published } from "@/lib/published";

/** The page is made completely before it is sent, so an address without a project answers 404. */
export const ensureStatic = "navigation";

type Props = { params: Promise<{ slug: string }> };

/** Published projects are ready-made; one published later is rendered on its first visit. */
export async function generateStaticParams() {
  const projects = projectList(await published());
  return projects.length ? projects.map(({ slug }) => ({ slug })) : [{ slug: "no-projects-yet" }];
}

async function find(params: Props["params"]) {
  const { slug } = await params;
  const content = await getContent();
  const projects = projectList(content);
  const project = projects.find((p) => p.slug === slug);
  const row = content.projects?.find((p) => p.slug === slug);
  return project && row ? { project, row, total: projects.length } : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const found = await find(params);
  if (!found) return { title: "Not found", robots: { index: false } };
  const { project } = found;
  const image = project.cover?.src;
  return {
    title: project.title,
    description: project.summary,
    alternates: { canonical: project.href },
    ...(image ? { openGraph: { title: project.title, description: project.summary, images: [image] } } : {}),
  };
}

export default async function Page({ params }: Props) {
  const found = await find(params);
  if (!found) notFound();
  const { project, row, total } = found;
  const title = row.pageTitle || project.title;
  const gallery = { slug: project.slug, title: row.galleryTitle || "Gallery" };
  const filled = project.count > 0;
  return (
    <ProjectPage
      slug={project.slug}
      hero={<ProjectHero project={{ ...project, title, subtitle: title === project.title ? project.subtitle : project.title }} total={total} meta={projectFacts(row, project.count)} />}
    >
      {row.template === "logos" && filled && <LogoFolio {...gallery} />}
      {row.template === "posters" && filled && <PosterWall {...gallery} />}
      {row.template === "packaging" && filled && <PackagingShowcase {...gallery} />}
      {row.template === "brand" && (
        <>
          <Intro />
          <Construction />
          <BrandSystem />
          <Applications />
        </>
      )}
      <ProjectStory project={row} />
    </ProjectPage>
  );
}
