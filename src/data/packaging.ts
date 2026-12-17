import type { PackagingWork } from "@/types";
import { image, withImage } from "@/lib/images";

/** Packaging designs from Portfolio.pdf, page 14. Names are as printed on each pack. */
const packaging = [
  { slug: "nutzora-dates", brand: "Nutzora", product: "Natural Dates", category: "Food" },
  { slug: "nirva-neem-face-wash", brand: "Nirva", product: "Neem Face Wash", category: "Skincare" },
  { slug: "gaming-mouse", brand: "Logitech G", product: "Gaming Mouse", category: "Electronics" },
  { slug: "one-zero-pineapple", brand: "One Zero", product: "Pineapple Drink", category: "Beverage" },
  { slug: "nutoria-milk-chocolate", brand: "Nutoria", product: "Milk Chocolate", category: "Confectionery" },
].map((p) => ({ ...p, image: image(`/images/packaging/${p.slug}.webp`) }));

export const packagingWorks: PackagingWork[] = withImage(packaging);
