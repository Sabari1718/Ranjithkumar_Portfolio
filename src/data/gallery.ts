import type { ImageAsset } from "@/types";
import { image } from "@/lib/images";

export type GalleryPiece = { slug: string; title: string; image: ImageAsset; white?: boolean };

/**
 * Original artwork that streams past in the Home ⇄ Work transition. Only
 * real pieces from Portfolio.pdf; ones whose file is missing are left out.
 */
const pieces: { slug: string; title: string; src: string; white?: boolean }[] = [
  { slug: "packaging", title: "One Zero — Pineapple Drink", src: "/images/packaging/one-zero-pineapple.webp" },
  { slug: "social-media", title: "Classic Watches", src: "/images/social/classic-watches.webp" },
  { slug: "aquapure", title: "AquaPure — Bottle", src: "/images/aquapure/bottle.webp" },
  { slug: "logo-folio", title: "Brew Heaven", src: "/images/logos/brew-heaven.webp", white: true },
  { slug: "social-media", title: "Lemon Soda", src: "/images/social/lemon-soda.webp" },
  { slug: "packaging", title: "Nutoria — Milk Chocolate", src: "/images/packaging/nutoria-milk-chocolate.webp" },
  { slug: "aquapure", title: "AquaPure — Stationery", src: "/images/aquapure/stationery.webp" },
  { slug: "social-media", title: "Time to Travel", src: "/images/social/travel.webp" },
  { slug: "logo-folio", title: "Iron Pulse Gym", src: "/images/logos/iron-pulse-gym.webp", white: true },
  { slug: "packaging", title: "Nutzora — Natural Dates", src: "/images/packaging/nutzora-dates.webp" },
  { slug: "social-media", title: "Real Estate", src: "/images/social/real-estate.webp" },
  { slug: "aquapure", title: "AquaPure — Van", src: "/images/aquapure/van.webp" },
];

export const galleryPieces: GalleryPiece[] = pieces.flatMap((p) => {
  const img = image(p.src);
  return img ? [{ slug: p.slug, title: p.title, image: img, ...(p.white ? { white: true } : {}) }] : [];
});
