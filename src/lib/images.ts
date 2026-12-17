import manifest from "@/data/images.generated.json";
import type { ImageAsset } from "@/types";

type Entry = { width: number; height: number; blur: string | null };
const images = manifest.images as Record<string, Entry>;

/**
 * Looks up an extracted artwork file (see scripts/extract-portfolio.mjs).
 * Returns null when the file does not exist, so callers can hide the slot
 * instead of rendering a broken image or a placeholder.
 */
export function image(src: string): ImageAsset | null {
  const entry = images[src];
  if (!entry) return null;
  return {
    src,
    width: entry.width,
    height: entry.height,
    ...(entry.blur ? { blurDataURL: entry.blur } : {}),
  };
}

/** Keeps only the items whose artwork exists. */
export function withImage<T extends { image: ImageAsset | null }>(items: T[]) {
  return items.filter((item): item is T & { image: ImageAsset } => item.image !== null);
}

export const aspect = (img: Pick<ImageAsset, "width" | "height">) => `${img.width} / ${img.height}`;

/** The artwork that came with the site, for the admin's file picker. */
export const originalImages = Object.entries(images).map(([src, { width, height }]) => ({ src, width, height }));
