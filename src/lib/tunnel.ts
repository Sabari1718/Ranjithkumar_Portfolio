import { galleryPieces, type GalleryPiece } from "@/data/gallery";
import { caseValues } from "./brand-case";
import type { PublicContent } from "./content-fields";
import { picture } from "./pictures";
import { projectList } from "./project-list";

/**
 * Eight pieces for the Home ⇄ Work transition: the original selection while it is still
 * published, topped up with covers and artwork that have been added since.
 */
export function tunnel(content: PublicContent): GalleryPiece[] {
  const slugs = new Set(projectList(content).map((p) => p.slug));
  const art = (content.artwork ?? []).filter((row) => slugs.has(row.project));
  const live = new Set([...art.map((row) => row.image), ...(slugs.has("aquapure") ? Object.values({ ...caseValues, ...content.brandCase?.[0] }) : [])]);
  const kept = galleryPieces.filter((piece) => live.has(piece.image.src));
  const more = [...(content.projects ?? []).map((p) => ({ slug: p.slug, title: p.title, src: p.cover })), ...art.map((row) => ({ slug: row.project, title: row.title, src: row.image }))].flatMap((row) => {
    const image = picture(content, row.src);
    return image && !kept.some((piece) => piece.image.src === image.src) ? [{ slug: row.slug, title: row.title, image }] : [];
  });
  return [...kept, ...more.filter((piece, i) => more.findIndex((p) => p.image.src === piece.image.src) === i)].slice(0, 8);
}
