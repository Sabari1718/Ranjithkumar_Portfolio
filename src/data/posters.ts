import type { Poster } from "@/types";
import { image, withImage } from "@/lib/images";

/**
 * Social media posters from Portfolio.pdf, pages 11–12, in page order.
 * Titles are the headline printed on each poster.
 */
const posters = [
  { slug: "skin-care", title: "Skin Care" },
  { slug: "special-chicken", title: "Today's Special Chicken" },
  { slug: "chocolate-cupcake", title: "Delicious Chocolate Cupcake" },
  { slug: "modern-furniture", title: "Modern Furniture" },
  { slug: "creative-marketing-agency", title: "Creative Marketing Agency" },
  { slug: "classic-watches", title: "Couple Classic Watches" },
  { slug: "jamun-honey", title: "Jamun Honey" },
  { slug: "best-car-rental", title: "Best Car Rental" },
  { slug: "travel", title: "Time to Travel" },
  { slug: "exclusive-collection", title: "Exclusive Collection" },
  { slug: "smart-phone", title: "Smart Phone" },
  { slug: "new-arrival-shoes", title: "New Arrival" },
  { slug: "headphone", title: "New Arrival Headphone" },
  { slug: "necklace", title: "Elegance That Never Fade" },
  { slug: "real-estate", title: "Comfort Spaces" },
  { slug: "lemon-soda", title: "Lemon Soda" },
].map((p) => ({ ...p, image: image(`/images/social/${p.slug}.webp`) }));

export const posterWorks: Poster[] = withImage(posters);

/** The phone mockup from page 11 that presents the posters as a feed. */
export const posterFeedMockup = image("/images/social/phone-mockup.webp");
