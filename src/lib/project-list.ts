import { getProject } from "@/data/projects";
import type { Project } from "@/types";
import { artwork } from "./artworks";
import { caseValues } from "./brand-case";
import { lines, pairs, withCount, type PublicContent, type Values } from "./content-fields";
import { picture } from "./pictures";

const galleries = ["logos", "posters", "packaging"];

/** Number of pieces a project shows. */
function pieces(content: PublicContent, row: Values) {
  if (galleries.includes(row.template)) return artwork(content, row.slug).length;
  const own = lines(row.gallery).length + lines(row.videos).length;
  if (row.template !== "brand") return own;
  const values = { ...caseValues, ...content.brandCase?.[0] };
  return own + Object.keys(values).filter((key) => key.startsWith("images.") && values[key]).length;
}

/** The published projects, in order. `featured`: only those on the homepage. */
export function projectList(content: PublicContent, featured = false): Project[] {
  return (content.projects ?? [])
    .map((row, i) => {
      const count = pieces(content, row);
      // Projects from the original portfolio keep the colour their page opens on.
      const original = getProject(row.slug);
      return {
        slug: row.slug,
        title: row.title,
        summary: row.summary,
        category: row.category,
        subtitle: withCount(row.subtitle ?? "", count),
        href: `/work/${row.slug}`,
        number: String(i + 1).padStart(2, "0"),
        cover: picture(content, row.cover),
        coverTone: row.coverTone || "#1C2127",
        coverFit: row.coverFit === "contain" ? ("contain" as const) : ("cover" as const),
        mosaic: row.coverFit === "mosaic",
        logoImages: row.coverFit === "mosaic" ? (galleries.includes(row.template) ? artwork(content, row.slug).map((p) => p.image) : lines(row.gallery).flatMap((src) => picture(content, src) ?? [])) : undefined,
        count,
        color: original?.color ?? "#1C2127",
        tone: original?.tone ?? ("light" as const),
        featured: row.featured !== "false",
      };
    })
    .filter((project) => !featured || project.featured);
}

/** The facts under a project's title. */
export function projectFacts(row: Values, count: number) {
  const facts = pairs(row.facts).map((p) => ({ label: p.label, value: withCount(p.value, count) }));
  if (facts.length) return facts;
  return [
    { label: "Brand", value: row.brand },
    { label: "Client", value: row.client },
    { label: "Industry", value: row.industry },
    { label: "Tagline", value: row.tagline },
  ].filter((fact) => fact.value);
}
