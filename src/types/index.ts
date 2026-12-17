/** An image in public/images, with its intrinsic size and a tiny blurred placeholder. */
export interface ImageAsset {
  src: string;
  width: number;
  height: number;
  blurDataURL?: string;
}

export interface NavItem {
  label: string;
  href: string;
}

export type ContactKind = "email" | "phone" | "instagram" | "behance" | "linkedin" | "whatsapp" | "other";

export interface ContactLink {
  kind: ContactKind;
  label: string;
  /** Text shown on the button, e.g. the address or handle. */
  value: string;
  href: string;
}

export interface Project {
  slug: string;
  /** Number from the portfolio's table of contents. */
  number: string;
  title: string;
  /** Shown under the title (e.g. the brand for a case study). */
  subtitle: string;
  /** One-line description, verbatim from the portfolio divider pages. */
  summary: string;
  href: string;
  cover: ImageAsset | null;
  /** Background behind the cover (for transparent artwork). */
  coverTone: string;
  /** How the cover sits in its frame: artwork is never cropped when "contain". */
  coverFit: "cover" | "contain";
  /** Cover shows a mosaic of the logo folio instead of a single image. */
  mosaic?: boolean;
  logoImages?: ImageAsset[];
  /** Number of original pieces in the project (0 hides the project). */
  count: number;
  /** Dominant colour of the artwork: the project page (and the opening transition) wash to it. */
  color: string;
  /** Whether text on `color` is light or dark. */
  tone: "light" | "dark";
  /** Short category label for the album cards. */
  category: string;
  /** Also in the homepage gallery. */
  featured?: boolean;
}

export interface LogoWork {
  slug: string;
  name: string;
  image: ImageAsset;
}

export interface Poster {
  slug: string;
  title: string;
  image: ImageAsset;
}

export interface PackagingWork {
  slug: string;
  brand: string;
  product: string;
  /** Short label for the floating tag. */
  category: string;
  image: ImageAsset;
}
