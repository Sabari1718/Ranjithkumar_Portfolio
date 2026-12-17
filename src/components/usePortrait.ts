"use client";

import { photoSlots, ORIGINAL_PORTRAIT, type PhotoSlot } from "@/lib/content-fields";
import { isExternal } from "@/lib/pictures";
import { useContent } from "./ContentProvider";

/** The photo for one place on the site, or null when that place is empty or hidden. */
export function usePortrait(key: PhotoSlot) {
  const row = useContent().photo?.find((p) => p.key === key);
  const slot = photoSlots.find((s) => s.key === key)!;
  const src = row?.url || (slot.original ? ORIGINAL_PORTRAIT : "");
  if (!src || row?.hidden === "true") return null;
  const x = Number(row?.x || slot.x);
  const y = Number(row?.y || slot.y);
  const zoom = Number(row?.zoom || 1);
  const fit = (row?.fit || slot.fit) as "cover" | "contain";
  const moved = x !== slot.x || y !== slot.y || zoom !== 1 || fit !== slot.fit;
  return {
    src,
    alt: row?.alt ?? "",
    unoptimized: isExternal(src),
    /** Only what was changed in the Photo Manager; the design's own framing is in the classes. */
    style: moved ? { objectPosition: `${x}% ${y}%`, objectFit: fit, ...(zoom !== 1 ? { scale: String(zoom), transformOrigin: `${x}% ${y}%` } : {}) } : undefined,
  };
}
