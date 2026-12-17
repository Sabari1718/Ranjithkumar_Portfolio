import { linkList, type Values } from "@/lib/content-fields";
import type { ContactLink, ContactKind } from "@/types";

/** The original contact details, as on the resume. The admin edits them from there on. */
const details: Partial<Record<ContactKind, string>> = {
  email: "ranjithkumar120817@gmail.com",
  phone: "+91 8489306198",
  linkedin: "https://www.linkedin.com/in/ranjith-kumar-r-321630286/",
  instagram: "",
  behance: "",
};

const labels: Record<ContactKind, string> = {
  email: "Email",
  phone: "Mobile",
  instagram: "Instagram",
  behance: "Behance",
  linkedin: "LinkedIn",
  whatsapp: "WhatsApp",
  other: "Link",
};

export function toLink(kind: ContactKind, raw: string): ContactLink | null {
  const value = raw.trim();
  if (!value) return null;
  if (kind === "email") {
    const address = value.replace(/^mailto:/i, "");
    return { kind, label: labels[kind], value: address, href: `mailto:${address}` };
  }
  if (kind === "phone") {
    const number = value.replace(/^tel:/i, "");
    const dial = number.replace(/[\s().-]/g, "");
    if (!/^\+?\d+$/.test(dial)) return null;
    return { kind, label: labels[kind], value: number, href: `tel:${dial}` };
  }
  if (kind === "whatsapp") {
    const digits = value.replace(/\D/g, "");
    return digits ? { kind, label: labels[kind], value, href: `https://wa.me/${digits}` } : null;
  }
  if (kind === "linkedin" && /^@?[\w-]+$/.test(value)) {
    const handle = value.replace(/^@/, "");
    return { kind, label: labels[kind], value: `@${handle}`, href: `https://www.linkedin.com/in/${handle}` };
  }
  const href = /^https?:\/\//i.test(value) ? value : `https://${value}`;
  const pretty = href.replace(/^https?:\/\/(www\.)?/i, "").replace(/\/$/, "");
  return { kind, label: labels[kind], value: pretty, href };
}

/** Profiles open in a new tab; mail and phone links hand over to the visitor's own app. */
export const isProfile = (link: ContactLink) => link.kind !== "email" && link.kind !== "phone";

/** The original details as links, for the first import. */
export const contactLinks: ContactLink[] = (Object.keys(details) as ContactKind[])
  .map((kind) => toLink(kind, details[kind] ?? ""))
  .filter((link): link is ContactLink => link !== null);

/** The original contact section. */
export const contactIntro = {
  eyebrow: "Get in touch",
  heading: "Let's create something great.",
  text: "Need a logo, a brand identity, packaging or a video edit? Send a message with a few details and we can start from there.",
};

const kinds: ContactKind[] = ["email", "phone", "whatsapp", "linkedin", "instagram", "behance"];

/** Every contact link of the site, from the Contact page of the admin. Empty ones are left out. */
export function linksFor(row: Values = {}): ContactLink[] {
  const known = kinds.map((kind) => toLink(kind, row[kind] ?? "")).filter((link): link is ContactLink => link !== null);
  const more = linkList(row.socialLinks).map((l) => ({ kind: "other" as const, label: l.label, value: l.href.replace(/^https?:\/\/(www\.)?/i, "").replace(/\/$/, ""), href: l.href }));
  return [...known, ...more];
}
