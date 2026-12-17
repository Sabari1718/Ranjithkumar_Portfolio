import type { ImageAsset } from "@/types";
import type { PublicContent } from "./content-fields";
import { image } from "./images";

/** An image from the content, with its size: artwork that came with the site, or an uploaded file. */
export function picture(content: PublicContent, src: string | undefined): ImageAsset | null {
  if (!src) return null;
  return image(src) ?? { src, ...(content.media?.[src] ?? { width: 1200, height: 900 }) };
}

/** Files on another server (a media host) are shown as they are; our own go through the image optimizer. */
export const isExternal = (src: string) => /^https?:/i.test(src);
