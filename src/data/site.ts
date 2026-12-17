import type { NavItem } from "@/types";
import { image } from "@/lib/images";

/**
 * Personal information. Everything here comes from the brief or Portfolio.pdf.
 * Nothing is invented. Work history, education and skills are in ./career (the resume).
 */
export const site = {
  name: "Ranjith Kumar",
  firstName: "Ranjith",
  lastName: "Kumar",
  monogram: "RK.",
  role: "Graphic Designer & Video Editor",
  tagline: "Creating clean, meaningful and memorable visual identities.",

  /** Portfolio.pdf, page 2 (verbatim). */
  greeting: "Hello!",
  intro:
    "I am Ranjith Kumar, a Graphic Designer specializing in Logo Design and Brand Identity. I enjoy creating clean, modern, and meaningful visual identities that help businesses build a strong and memorable presence. My design approach focuses on simplicity, functionality, and timeless aesthetics, ensuring every brand communicates with clarity and confidence.",
  /** Phrases from the intro that get emphasis. */
  introHighlights: ["Logo Design", "Brand Identity"],
  /** The three qualities named in the intro's design approach. */
  approach: ["Simplicity", "Functionality", "Timeless aesthetics"],

  portrait: image("/images/portrait/ranjith-kumar.webp"),

  nav: [
    { label: "Home", href: "/home" },
    { label: "Work", href: "/home#work" },
    { label: "Experience", href: "/home#experience" },
    { label: "Education", href: "/home#education" },
    { label: "About", href: "/home#about" },
    { label: "Contact", href: "/home#contact" },
  ] satisfies NavItem[],

  colors: {
    paper: "#111418",
    surface: "#1C2127",
    ink: "#ECEFF3",
    accent: "#C6F432",
    muted: "#9AA3AE",
  },

  seo: {
    url: (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, ""),
    title: "Ranjith Kumar — Graphic Designer & Video Editor",
    description:
      "Portfolio of Ranjith Kumar, a graphic designer specializing in logo design and brand identity: logo folio, AquaPure branding, social media posters and packaging design.",
  },
} as const;
