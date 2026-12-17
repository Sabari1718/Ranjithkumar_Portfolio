import type { Project } from "@/types";
import { image } from "@/lib/images";
import { logoWorks } from "./logos";
import { posterWorks } from "./posters";
import { packagingWorks } from "./packaging";
import { aquapure } from "./aquapure";

/**
 * The six categories of Portfolio.pdf's table of contents. A category is listed on
 * the site only when its original artwork exists (count > 0): Print Media Design and
 * UI/UX Design have no artwork in the portfolio yet, so they stay hidden.
 */
const allProjects: Project[] = [
  {
    slug: "logo-folio",
    number: "01",
    title: "Logo Folio",
    subtitle: `${logoWorks.length} logos`,
    summary: "A curated collection of logo designs created across diverse industries.",
    href: "/work/logo-folio",
    // the cover is a mosaic of the logos themselves (see WorkCover)
    cover: image("/images/logos/aquapure.webp"),
    coverTone: "#FFFFFF",
    coverFit: "contain",
    mosaic: true,
    count: logoWorks.length,
    // the sheet the logos are presented on in the portfolio
    color: "#EDEDE8",
    tone: "dark",
    category: "Logo Design",
  },
  {
    slug: "aquapure",
    number: "02",
    title: "Branding Design",
    subtitle: "AquaPure",
    summary: "Crafting memorable brands through strategic design.",
    href: "/work/aquapure",
    cover: aquapure.images.bottle,
    coverTone: "#DCE8F5",
    coverFit: "cover",
    count: Object.values(aquapure.images).filter(Boolean).length,
    color: "#0F5DAA", // AquaPure primary blue
    tone: "light",
    category: "Brand Identity",
  },
  {
    slug: "social-media",
    number: "03",
    title: "Social Media Posters",
    subtitle: `${posterWorks.length} posters`,
    summary: "Creative visuals crafted to engage, inspire, and elevate digital brands.",
    href: "/work/social-media",
    cover: image("/images/social/phone-mockup.webp"),
    coverTone: "#E4E4DE",
    coverFit: "contain",
    count: posterWorks.length,
    color: "#462C38",
    tone: "light",
    category: "Social Media",
  },
  {
    slug: "packaging",
    number: "04",
    title: "Packaging Design",
    subtitle: `${packagingWorks.length} products`,
    summary: "Creating impactful packaging that blends creativity, branding, and consumer appeal.",
    href: "/work/packaging",
    cover: image("/images/packaging/one-zero-pineapple.webp"),
    coverTone: "#0E3B4A",
    coverFit: "cover",
    count: packagingWorks.length,
    color: "#0E3B4A", // the deep water of the One Zero artwork
    tone: "light",
    category: "Packaging",
  },
  {
    slug: "print-media",
    number: "05",
    title: "Print Media Design",
    subtitle: "",
    summary: "",
    href: "/work/print-media",
    cover: null,
    coverTone: "#FFFFFF",
    coverFit: "cover",
    count: 0,
    color: "#121212",
    tone: "light",
    category: "Print",
  },
  {
    slug: "ui-ux",
    number: "06",
    title: "UI/UX Design",
    subtitle: "",
    summary: "",
    href: "/work/ui-ux",
    cover: null,
    coverTone: "#FFFFFF",
    coverFit: "cover",
    count: 0,
    color: "#121212",
    tone: "light",
    category: "UI/UX",
  },
];

/** Projects with real artwork, in portfolio order. */
export const projects = allProjects.filter((p) => p.count > 0 && p.cover !== null);

export function getProject(slug: string) {
  return projects.find((p) => p.slug === slug) ?? null;
}

/** The next project in the list (wraps around), for the "next project" footer. */
export function nextProject(slug: string) {
  const i = projects.findIndex((p) => p.slug === slug);
  return projects[(i + 1) % projects.length];
}
