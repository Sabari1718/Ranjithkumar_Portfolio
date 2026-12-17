import type { MetadataRoute } from "next";
import { site } from "@/data/site";
import { projectList } from "@/lib/project-list";
import { published } from "@/lib/published";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const projects = projectList(await published());
  return [
    { url: site.seo.url, changeFrequency: "monthly", priority: 1 },
    { url: `${site.seo.url}/home`, changeFrequency: "monthly", priority: 0.95 },
    { url: `${site.seo.url}/work`, changeFrequency: "monthly", priority: 0.9 },
    ...projects.map((p) => ({ url: `${site.seo.url}${p.href}`, changeFrequency: "monthly" as const, priority: 0.8 })),
  ];
}
