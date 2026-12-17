import type { LogoWork } from "@/types";
import { image, withImage } from "@/lib/images";

/** The 12 original logos from Portfolio.pdf, page 5, in the order they appear there. */
const logos = [
  { slug: "spicebowl", name: "SpiceBowl" },
  { slug: "green-valley-villas", name: "Green Valley Villas" },
  { slug: "urban-wear", name: "Urban Wear" },
  { slug: "iron-pulse-gym", name: "Iron Pulse Gym" },
  { slug: "nova-tech", name: "Nova Tech" },
  { slug: "brew-heaven", name: "Brew Heaven" },
  { slug: "zenith-finance", name: "Zenith Finance" },
  { slug: "aquapure", name: "AquaPure" },
  { slug: "pixel-craft-studio", name: "Pixel Craft Studio" },
  { slug: "aura-skin-clinic", name: "Aura Skin Clinic" },
  { slug: "econest-interiors", name: "EcoNest Interiors" },
  { slug: "petverse", name: "PetVerse" },
].map((logo) => ({ ...logo, image: image(`/images/logos/${logo.slug}.webp`) }));

export const logoWorks: LogoWork[] = withImage(logos);
