import type { ImageAsset } from "@/types";
import { projects } from "./projects";
import { logoWorks } from "./logos";
import { posterWorks } from "./posters";
import { packagingWorks } from "./packaging";
import { aquapure } from "./aquapure";

export type Service = {
  slug: string;
  number: string;
  title: string;
  /** Verbatim from the portfolio's divider page for the category. */
  summary: string;
  href: string;
  /** Real items from the category (names of the pieces, deliverables that exist). */
  tags: string[];
  /** Three original pieces from the category. */
  thumbs: { image: ImageAsset; white?: boolean }[];
};

const present = <T,>(xs: (T | null | undefined)[]) => xs.filter((x): x is T => x != null);

/** What each category covers, built only from what the portfolio contains. */
const details: Record<string, { title: string; tags: string[]; thumbs: { image: ImageAsset; white?: boolean }[] }> = {
  "logo-folio": {
    title: "Logo Design",
    tags: [...logoWorks.slice(0, 4).map((l) => l.name), `+${Math.max(0, logoWorks.length - 4)} more`],
    thumbs: logoWorks.slice(0, 3).map((l) => ({ image: l.image, white: true })),
  },
  aquapure: {
    title: "Brand Identity",
    tags: present([
      aquapure.images.logo && "Logo system",
      aquapure.images.bottle && "Bottle",
      aquapure.images.stationery && "Stationery",
      aquapure.images.van && "Vehicle",
      aquapure.images.store && "Storefront",
      aquapure.images.websiteLaptop && "Website",
      aquapure.images.appIcon && "App icon",
    ]),
    thumbs: present([aquapure.images.bottle, aquapure.images.stationery, aquapure.images.van]).map((image) => ({ image })),
  },
  "social-media": {
    title: "Social Media Posters",
    tags: [...posterWorks.slice(0, 4).map((p) => p.title), `+${Math.max(0, posterWorks.length - 4)} more`],
    thumbs: posterWorks.slice(0, 3).map((p) => ({ image: p.image })),
  },
  packaging: {
    title: "Packaging Design",
    tags: [...new Set(packagingWorks.map((p) => p.category))],
    thumbs: packagingWorks.slice(0, 3).map((p) => ({ image: p.image })),
  },
};

export const services: Service[] = projects.flatMap((p) => {
  const d = details[p.slug];
  if (!d) return [];
  return [{ slug: p.slug, number: p.number, title: d.title, summary: p.summary, href: p.href, tags: d.tags.filter((t) => t !== "+0 more"), thumbs: d.thumbs }];
});
