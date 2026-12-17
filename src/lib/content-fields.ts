/**
 * Content helpers shared by the public site and the admin. The full description of every
 * module (labels, field types, checks) is in cms-schema.ts, which only the admin loads.
 *
 * Each record is a flat set of text values. Lists keep one item per line; links and label
 * pairs keep one "Label | value" per line.
 */
export type Values = Record<string, string>;

export type Module =
  | "opening" | "hero" | "projects" | "artwork" | "brandCase" | "videos" | "experience" | "education" | "skills" | "tools"
  | "services" | "about" | "contact" | "resume" | "labels" | "footer" | "settings";

export type MediaInfo = { width: number; height: number; blurDataURL?: string };
export type PublicContent = Partial<Record<Module | "photo", Values[]>> & { media?: Record<string, MediaInfo> };

/** "a\nb" → ["a", "b"] */
export const lines = (value = "") => value.split("\n").map((s) => s.trim()).filter(Boolean);

/** "Label | value" lines → pairs. */
export const pairs = (value = "") =>
  lines(value).map((line) => {
    const i = line.indexOf("|");
    return i < 0 ? { label: line, value: "" } : { label: line.slice(0, i).trim(), value: line.slice(i + 1).trim() };
  });

/** Web, mail and phone addresses, and paths on this site. Nothing else may become a link. */
export const isLink = (href: string) => /^(https?:\/\/|mailto:|tel:)[^\s\\]+$/i.test(href) || /^\/(?![/\\])[^\s\\]*$/.test(href);
export const linkList = (value = "") => pairs(value).map((p) => ({ label: p.label, href: p.value })).filter((l) => l.label && isLink(l.href));

/** "{count} works" → "14 works" */
export const withCount = (text: string, count: number) => text.replaceAll("{count}", String(count));

/**
 * Sections of the homepage, in their original order. `parts` can be hidden on their own:
 * experience and education share one timeline.
 */
export const sectionList = [
  { key: "hero", label: "Main hero", parts: [{ key: "hero", label: "Main hero" }] },
  { key: "work", label: "Selected work", parts: [{ key: "work", label: "Selected work" }] },
  { key: "services", label: "Services", parts: [{ key: "services", label: "Services" }] },
  { key: "videos", label: "Video projects", parts: [{ key: "videos", label: "Video projects" }] },
  { key: "career", label: "Experience and education", parts: [{ key: "experience", label: "Experience" }, { key: "education", label: "Education" }] },
  { key: "skills", label: "Skills and software tools", parts: [{ key: "skills", label: "Skills and software tools" }] },
  { key: "about", label: "About me", parts: [{ key: "about", label: "About me" }] },
  { key: "contact", label: "Contact", parts: [{ key: "contact", label: "Contact" }] },
] as const;
export type SectionKey = (typeof sectionList)[number]["key"];

/** The saved order, with sections it does not mention kept in their original place at the end. */
export function orderedSections(saved = ""): SectionKey[] {
  const known = sectionList.map((s) => s.key) as SectionKey[];
  const chosen = lines(saved).filter((k): k is SectionKey => (known as string[]).includes(k));
  return [...new Set([...chosen, ...known])];
}

/** The independent photo places. `original`: shows the portrait the site came with until another photo is chosen. `x`, `y`: the resting position, in percent. */
export const photoSlots = [
  { key: "opening", label: "Opening screen photo", where: "On the first screen, above the Play button", original: true, ratio: 0.75, fit: "cover", x: 50, y: 0, preview: "/" },
  { key: "hero", label: "Main hero photo", where: "Top of the homepage, over your name", original: true, ratio: 0.8, fit: "contain", x: 50, y: 100, preview: "/home" },
  { key: "about", label: "About me photo", where: "The About me card", original: true, ratio: 0.8, fit: "contain", x: 50, y: 100, preview: "/home#about" },
  { key: "contact", label: "Contact photo", where: "Beside the contact heading", original: false, ratio: 1, fit: "cover", x: 50, y: 50, preview: "/home#contact" },
  { key: "navigation", label: "Navigation profile photo", where: "The round photo in the menu", original: true, ratio: 1, fit: "cover", x: 50, y: 0, preview: "/home" },
  { key: "footer", label: "Footer photo", where: "Beside your name in the footer", original: false, ratio: 1, fit: "cover", x: 50, y: 50, preview: "/home#contact" },
] as const;
export type PhotoSlot = (typeof photoSlots)[number]["key"];
export const ORIGINAL_PORTRAIT = "/images/portrait/ranjith-kumar.webp";
