import "./lib/env.mjs";
import { PrismaClient, type Prisma } from "@prisma/client";
import { caseValues } from "../src/lib/brand-case";
import type { Module, Values } from "../src/lib/content-fields";
import { education, jobs, resume, skills, tools } from "../src/data/career";
import { contactIntro, contactLinks } from "../src/data/contact";
import { logoWorks } from "../src/data/logos";
import { packagingWorks } from "../src/data/packaging";
import { posterWorks } from "../src/data/posters";
import { projects } from "../src/data/projects";
import { services } from "../src/data/services";
import { site } from "../src/data/site";

/**
 * Puts the original portfolio content into the database, once.
 *
 * Every step leaves a marker row (module "migration"), so running this again changes
 * nothing: content that was edited or deleted in the admin stays edited or deleted.
 */
const db = new PrismaClient();
const join = (items: readonly string[]) => items.join("\n");
const [startYear, endYear] = education.years.split("–").map((y) => y.trim());
const layout: Record<string, Values> = {
  "logo-folio": { template: "logos", coverFit: "mosaic", galleryTitle: "The exhibition", subtitle: "{count} logos", facts: "Logos | {count}\nDiscipline | Logo Design" },
  aquapure: { template: "brand", pageTitle: "AquaPure", facts: "Brand | AquaPure\nIndustry | Beverage\nTagline | Pure Water, Pure Life" },
  "social-media": { template: "posters", galleryTitle: "The feed", subtitle: "{count} posters", facts: "Posters | {count}\nFormat | Instagram, 1:1" },
  packaging: { template: "packaging", galleryTitle: "Packaging gallery", subtitle: "{count} products", facts: "Products | {count}\nDiscipline | Packaging Design" },
};
const serviceIcons: Record<string, string> = { "logo-folio": "pen", aquapure: "gem", "social-media": "smartphone", packaging: "package" };

const original: Record<Exclude<Module, "videos">, Values[]> = {
  opening: [{ heading: "Think", accentHeading: "Creatively", name: site.name, role: site.role, greeting: site.greeting, tagline: site.tagline, playLabel: "Explore Portfolio", background: "" }],
  hero: [{ firstName: site.firstName, lastName: site.lastName, role: site.role, tagline: site.tagline, workLabel: "View work", contactLabel: "Contact", artwork: "" }],
  projects: projects.map((p) => ({
    title: p.title,
    slug: p.slug,
    category: p.category,
    subtitle: p.subtitle,
    summary: p.summary,
    cover: p.cover?.src ?? "",
    coverTone: p.coverTone,
    coverFit: p.coverFit,
    featured: "true",
    ...layout[p.slug],
  })),
  artwork: [
    ...logoWorks.map((l) => ({ title: l.name, project: "logo-folio", image: l.image.src })),
    ...posterWorks.map((p) => ({ title: p.title, project: "social-media", image: p.image.src })),
    ...packagingWorks.map((p) => ({ title: p.brand, product: p.product, category: p.category, project: "packaging", image: p.image.src })),
  ],
  brandCase: [caseValues],
  experience: jobs.map((j) => ({ company: j.company, role: j.role, start: j.start, end: j.end, duties: join(j.duties) })),
  education: [{ degree: education.degree, college: education.college, startYear, endYear, scoreType: "cgpa", score: String(education.cgpa) }],
  skills: skills.flatMap((group) => group.items.map((name) => ({ name, category: group.title }))),
  tools: tools.map((t) => ({ ...t })),
  services: services.map((s) => ({
    title: s.title,
    summary: s.summary,
    tags: join(s.tags),
    href: s.href,
    icon: serviceIcons[s.slug] ?? "pen",
    image: "",
    thumbs: join(s.thumbs.map((t) => t.image.src)),
  })),
  about: [
    {
      heading: "Designing experiences",
      accentHeading: "that make sense.",
      name: site.name,
      role: site.role,
      greeting: site.greeting,
      paragraphs: site.intro,
      highlights: join(site.introHighlights),
      approach: join(site.approach),
    },
  ],
  contact: [
    {
      ...contactIntro,
      emailLabel: "Start a project",
      resumeLabel: "Download resume",
      ...Object.fromEntries(contactLinks.map((l) => [l.kind, l.kind === "email" || l.kind === "phone" ? l.value : l.href])),
    },
  ],
  resume: [{ name: resume.fileName, url: resume.href }],
  labels: [
    {
      workTitle: "Selected",
      workAccent: "work",
      workLink: "All projects",
      servicesLabel: "Services",
      servicesTitle: "What I help\nyou to",
      servicesAccent: "Shape...",
      videosTitle: "Video",
      videosAccent: "projects",
      experienceTitle: "Experience",
      projectsLink: "Browse projects",
      educationTitle: "Education",
      skillsTitle: "Skills",
      toolsTitle: "Software tools",
      specializationTitle: "Specialization",
      approachTitle: "Design approach",
      worksTitle: "Selected",
      worksAccent: "Works",
      worksText: "Logo design, brand identity, social media and packaging — original work from the portfolio. Press play on any piece to open it.",
      libraryTitle: "Every",
      libraryAccent: "piece",
      libraryLabel: "The library",
    },
  ],
  footer: [
    { name: site.name, role: site.role, copyright: "© {year} Ranjith Kumar. All rights reserved.", navigationTitle: "Browse", workTitle: "Selected work", contactTitle: "Get in touch" },
  ],
  settings: [
    {
      siteName: site.name,
      title: site.seo.title,
      description: site.seo.description,
      navigation: join(site.nav.map((n) => `${n.label} | ${n.href}`)),
      sectionOrder: join(["hero", "work", "services", "videos", "career", "skills", "about", "contact"]),
      hiddenSections: "",
    },
  ],
};

/** Texts the site showed whenever these were empty, so an empty value here was never a choice. */
const shownWhenEmpty: Partial<Record<Module, string[]>> = {
  opening: ["heading", "accentHeading", "playLabel"],
  hero: ["workLabel", "contactLabel"],
  about: ["heading", "accentHeading"],
  contact: ["emailLabel", "resumeLabel"],
  brandCase: ["construction.0.text"],
};
/** What tells two records of a module apart. */
const identity: Partial<Record<Module, string>> = { projects: "slug", services: "href" };

/** Adds the fields an earlier version did not have. Values that are already there win. */
function complete(module: Module, row: Values | null): Values | null {
  if (!row) return null;
  const rows = original[module as keyof typeof original] ?? [];
  const id = identity[module];
  const source = id ? rows.find((o) => o[id] === row[id]) : rows.length === 1 && module !== "education" ? rows[0] : undefined;
  const next: Values = { ...row };
  for (const [key, value] of Object.entries(source ?? {})) {
    if (next[key] === undefined || (next[key] === "" && shownWhenEmpty[module]?.includes(key))) next[key] = value;
  }
  if (module === "about" && row.intro && !row.paragraphs) next.paragraphs = row.intro;
  if (module === "projects") {
    if (next.featured !== "false") next.featured = "true";
    next.template ||= "standard";
    next.coverFit ||= "contain";
    next.coverTone ||= "#1C2127";
    if (row.externalLink && !row.links) next.links = `View project | ${row.externalLink}`;
    // The counts follow the number of pieces now.
    const was = projects.find((p) => p.slug === row.slug)?.subtitle;
    if (source?.subtitle.includes("{count}") && row.subtitle === was) next.subtitle = source.subtitle;
  }
  if (module === "education" && !row.startYear && row.years) {
    const [from = "", to = ""] = row.years.match(/\d{4}/g) ?? [];
    Object.assign(next, { startYear: from, endYear: to, score: row.cgpa ?? "", scoreType: "cgpa" });
    delete next.years;
    delete next.cgpa;
  }
  if (module === "settings") {
    const hidden = (row.hiddenSections ?? "").toLowerCase().split(/[\s,]+/).filter(Boolean);
    next.hiddenSections = join(hidden.flatMap((key) => (key === "career" ? ["experience", "education"] : [key])));
    next.sectionOrder = join((row.sectionOrder || original.settings[0].sectionOrder).toLowerCase().split(/[\s,]+/).filter(Boolean));
  }
  return next;
}

async function main() {
  await db.$transaction(
    async (tx) => {
      const marked = async (key: string) => Boolean(await tx.contentEntry.findUnique({ where: { module_key: { module: "migration", key } } }));
      const mark = (key: string, note: Prisma.InputJsonValue = {}) => tx.contentEntry.create({ data: { module: "migration", key, draft: note } });
      const add = (module: string, key: string, order: number, draft: Values, published: Values | null) =>
        tx.contentEntry.create({ data: { module, key, displayOrder: order, draft, ...(published ? { published } : {}) } });

      for (const [module, rows] of Object.entries(original)) {
        if (await marked(`import-${module}`)) continue;
        for (const [i, values] of rows.entries()) await add(module, `original-${i}`, i, values, values);
        await mark(`import-${module}`);
        console.log(`Imported ${module}: ${rows.length}`);
      }

      if (!(await marked("fields-v2"))) {
        const before = await tx.contentEntry.findMany({ where: { module: { notIn: ["migration", "photo"] } }, orderBy: [{ displayOrder: "asc" }, { id: "asc" }] });
        // The rows as they were, in case anyone ever needs to look back.
        await mark("fields-v2", { before: before.map(({ module, key, displayOrder, draft, published }) => ({ module, key, displayOrder, draft, published })) } as Prisma.InputJsonObject);

        for (const row of before) {
          if (row.module === "skills") continue;
          const draft = complete(row.module as Module, row.draft as Values)!;
          const published = complete(row.module as Module, row.published as Values | null);
          if (JSON.stringify([draft, published]) !== JSON.stringify([row.draft, row.published]))
            await tx.contentEntry.update({ where: { id: row.id }, data: { draft, ...(published ? { published } : {}) } });
        }

        // Skills used to be one record per group; each one is its own record now.
        const groups = before.filter((row) => row.module === "skills" && typeof (row.draft as Values).items === "string");
        let order = 0;
        for (const group of groups) {
          const names = (values: Values | null) => (values?.items ?? "").split("\n").map((s) => s.trim()).filter(Boolean);
          const draft = group.draft as Values;
          const published = group.published as Values | null;
          const live = names(published);
          for (const name of new Set([...names(draft), ...live]))
            await add("skills", `${group.key}-${order}`, order++, { name, category: draft.title }, live.includes(name) ? { name, category: published!.title } : null);
          await tx.contentEntry.delete({ where: { id: group.id } });
        }
        console.log("Content brought up to the current fields.");
      }

      for (const key of ["opening", "hero", "about", "contact", "navigation", "footer"])
        await tx.contentEntry.upsert({ where: { module_key: { module: "photo", key } }, create: { module: "photo", key, draft: {} }, update: {} });
    },
    { timeout: 60_000 },
  );
  console.log("Content is ready.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
