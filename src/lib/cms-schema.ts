import { z } from "zod";
import { caseValues } from "./brand-case";
import { isLink, lines, pairs, photoSlots, type Module, type Values } from "./content-fields";
import { parseMonth } from "./duration";

/**
 * Every editable part of the portfolio, in one place: the admin forms and the checks on
 * the server both read these definitions.
 */
export type FieldType =
  | "text" | "textarea" | "list" | "paragraphs" | "links" | "pairs"
  | "image" | "images" | "video" | "videos" | "pdf"
  | "month" | "year" | "boolean" | "select" | "color" | "slug" | "url" | "email" | "phone" | "icon" | "project" | "sections";

export type Field = {
  key: string;
  label: string;
  type: FieldType;
  /** Heading the field is listed under in the form. */
  group?: string;
  help?: string;
  placeholder?: string;
  /** Needed before it can be published. */
  required?: boolean;
  options?: readonly { value: string; label: string }[];
  /** Most items in a list. */
  max?: number;
  /** Shares a row with the next field on wide screens. */
  half?: boolean;
};

export type ModuleDef = {
  label: string;
  /** "Add new …" */
  singular: string;
  description: string;
  kind: "collection" | "single";
  fields: readonly Field[];
  /** Values shown under the title in lists. */
  subtitle?: readonly string[];
  /** First one that is set becomes the list thumbnail. */
  image?: readonly string[];
  /** Where a preview opens. */
  preview: string;
  /** A field that splits the list into tabs. */
  groupBy?: string;
};

const f = (key: string, label: string, type: FieldType = "text", more: Omit<Field, "key" | "label" | "type"> = {}): Field => ({ key, label, type, ...more });
const req = { required: true } as const;

/** The `end` of a current job. */
export const PRESENT = "Present";

const templates = [
  { value: "standard", label: "Standard: text, gallery and videos" },
  { value: "logos", label: "Logo wall (shows its Artwork pieces)" },
  { value: "posters", label: "Poster wall (shows its Artwork pieces)" },
  { value: "packaging", label: "Product showcase (shows its Artwork pieces)" },
  { value: "brand", label: "AquaPure brand case study" },
] as const;

const spaced = (s: string) => {
  const words = s.replace(/([A-Z])/g, " $1").toLowerCase();
  return words[0].toUpperCase() + words.slice(1);
};

/** Labels for the AquaPure case study, worked out from its structure. */
function caseField(path: string): Field | null {
  const parts = path.split(".");
  const last = parts.at(-1)!;
  if (last === "id") return null;
  const n = Number(parts[1]) + 1;
  switch (parts[0]) {
    case "images":
      return f(path, spaced(last), "image", { group: "Artwork", half: true });
    case "variants":
      return f(path, `Background ${n}: ${last}`, last === "image" ? "image" : "text", { group: "Logo on backgrounds", half: true });
    case "palette":
      return f(path, `Colour ${n}: ${last === "hex" ? "colour" : "text on it"}`, "color", { group: "Colours", half: true, ...req });
    case "colorMeaning":
      return f(path, last === "title" ? "Heading" : `Meaning ${Number(last) + 1}`, "text", { group: "What the colour stands for", half: last !== "title" });
    case "features":
      return f(path, `Feature ${n}: ${last}`, "text", { group: "Key features", half: true });
    case "construction":
      return f(path, `Step ${n}: ${last === "kicker" ? "small label" : last}`, last === "text" ? "textarea" : "text", { group: "Logo construction", half: last !== "text" });
    case "applications":
      return f(path, last === "accent" ? "Heading, lime part" : last === "title" ? "Heading" : "Text", last === "text" ? "textarea" : "text", { group: "Brand applications", half: last !== "text" });
    case "typeface":
      return f(path, parts[1] === "qualities" ? `Quality ${Number(last) + 1}` : spaced(last), last === "text" ? "textarea" : "text", { group: "Typeface" });
    default:
      return f(path, spaced(last), last === "intro" ? "textarea" : "text", { group: "Brand", ...(last === "brand" ? req : {}) });
  }
}

export const modules: Record<Module, ModuleDef> = {
  opening: {
    label: "Opening screen",
    singular: "opening screen",
    description: "The first screen visitors see, with the Play button.",
    kind: "single",
    preview: "/",
    fields: [
      f("heading", "First large word", "text", { ...req, group: "Large type", half: true }),
      f("accentHeading", "Second large word (lime)", "text", { ...req, group: "Large type", half: true }),
      f("name", "Name", "text", { ...req, group: "Introduction", half: true }),
      f("role", "Professional title", "text", { ...req, group: "Introduction", half: true }),
      f("greeting", "Supporting text above the name", "text", { group: "Introduction", half: true }),
      f("playLabel", "Play button label", "text", { ...req, group: "Introduction", half: true }),
      f("tagline", "Introduction text", "textarea", { group: "Introduction" }),
      f("background", "Background image", "image", { group: "Background", help: "Optional. It sits dimmed behind the moving light. The profile photo is in Photo Manager." }),
    ],
  },
  hero: {
    label: "Hero section",
    singular: "hero section",
    description: "The top of the homepage, with your name across the screen.",
    kind: "single",
    preview: "/home",
    fields: [
      f("firstName", "Main heading, first line", "text", { ...req, group: "Heading", half: true }),
      f("lastName", "Main heading, second line (lime)", "text", { group: "Heading", half: true }),
      f("role", "Professional designation", "text", { ...req, group: "Text" }),
      f("tagline", "Description", "textarea", { group: "Text" }),
      f("workLabel", "Work button label", "text", { group: "Buttons", half: true, help: "Empty: no button." }),
      f("contactLabel", "Contact button label", "text", { group: "Buttons", half: true, help: "Empty: no button." }),
      f("artwork", "Floating artwork", "images", { group: "Floating artwork", max: 6, help: "Up to 6 pieces drift behind the name. Drag to change the order. The hero photo is in Photo Manager." }),
    ],
  },
  projects: {
    label: "Projects",
    singular: "project",
    description: "Everything in the Work section. Publishing a project creates its page.",
    kind: "collection",
    preview: "/work",
    groupBy: "category",
    subtitle: ["category", "subtitle"],
    image: ["cover"],
    fields: [
      f("title", "Project title", "text", { ...req, group: "Basics", half: true }),
      f("slug", "Web address", "slug", { ...req, group: "Basics", half: true, help: "The end of the link: /work/your-project" }),
      f("category", "Category", "text", { ...req, group: "Basics", half: true, placeholder: "Brand Identity" }),
      f("subtitle", "Short label", "text", { group: "Basics", half: true, help: "{count} becomes the number of pieces." }),
      f("summary", "Short description", "textarea", { ...req, group: "Basics" }),
      f("featured", "Featured on the homepage", "boolean", { group: "Basics", help: "Every published project is on the Work page. Featured ones are in the homepage gallery too." }),
      f("cover", "Cover image", "image", { ...req, group: "Cover" }),
      f("coverFit", "How the cover fits", "select", {
        group: "Cover",
        half: true,
        options: [{ value: "cover", label: "Fill the frame" }, { value: "contain", label: "Show the whole image" }, { value: "mosaic", label: "Mosaic of its artwork pieces" }],
      }),
      f("coverTone", "Colour behind the cover", "color", { group: "Cover", half: true }),
      f("heroImage", "Hero image", "image", { group: "Cover", help: "A wide image under the opening of its page." }),
      f("template", "Page layout", "select", { group: "Project page", half: true, options: templates }),
      f("pageTitle", "Title on its page", "text", { group: "Project page", half: true, help: "Empty: the project title." }),
      f("facts", "Facts under the title", "pairs", { group: "Project page", max: 8, placeholder: "Industry | Beverage", help: "Empty: brand, client, industry and tagline. {count} becomes the number of pieces." }),
      f("brand", "Brand name", "text", { group: "Brand", half: true }),
      f("client", "Client name", "text", { group: "Brand", half: true }),
      f("industry", "Industry", "text", { group: "Brand", half: true }),
      f("tagline", "Project tagline", "text", { group: "Brand", half: true }),
      f("description", "Full description", "textarea", { group: "Story" }),
      f("overview", "Project overview", "textarea", { group: "Story" }),
      f("objectives", "Design objectives", "list", { group: "Story" }),
      f("audience", "Target audience", "text", { group: "Details", half: true }),
      f("logoStyle", "Logo style", "text", { group: "Details", half: true }),
      f("personality", "Brand personality", "text", { group: "Details", half: true }),
      f("values", "Core values", "text", { group: "Details", half: true }),
      f("packaging", "Packaging information", "text", { group: "Details" }),
      f("tools", "Tools used", "list", { group: "Details" }),
      f("customFields", "Extra information", "pairs", { group: "Details", placeholder: "Year | 2026" }),
      f("galleryTitle", "Gallery heading", "text", { group: "Gallery and videos", placeholder: "Gallery" }),
      f("gallery", "Gallery images", "images", { group: "Gallery and videos", max: 60 }),
      f("videos", "Videos", "videos", { group: "Gallery and videos", max: 20 }),
      f("links", "External links", "links", { group: "Links", max: 10, placeholder: "Live website | https://…" }),
    ],
  },
  artwork: {
    label: "Artwork pieces",
    singular: "artwork piece",
    description: "The logos, posters and products inside the gallery projects and the library.",
    kind: "collection",
    preview: "/work",
    groupBy: "project",
    subtitle: ["project", "product", "category"],
    image: ["image"],
    fields: [
      f("title", "Name or brand", "text", { ...req, half: true }),
      f("project", "Project", "project", { ...req, half: true }),
      f("image", "Artwork", "image", req),
      f("product", "Product", "text", { half: true, help: "Used by the product showcase." }),
      f("category", "Category", "text", { half: true, help: "Used by the product showcase." }),
    ],
  },
  brandCase: {
    label: "AquaPure case study",
    singular: "case study",
    description: "The text, colours and artwork on the AquaPure page.",
    kind: "single",
    preview: "/work/aquapure",
    fields: Object.keys(caseValues).map(caseField).filter((field): field is Field => field !== null),
  },
  videos: {
    label: "Video projects",
    singular: "video",
    description: "The video section of the homepage. It appears once a video is published.",
    kind: "collection",
    preview: "/home#videos",
    groupBy: "category",
    subtitle: ["category"],
    image: ["thumbnail"],
    fields: [
      f("title", "Video title", "text", { ...req, half: true }),
      f("category", "Category", "text", { half: true, placeholder: "Promotional video" }),
      f("description", "Description", "textarea"),
      f("url", "Video", "video", { ...req, help: "Upload an MP4 or WebM, or paste a YouTube, Vimeo or other https:// link." }),
      f("thumbnail", "Thumbnail", "image", { help: "Shown until the video plays." }),
      f("featured", "Featured", "boolean", { help: "Featured videos are shown large." }),
    ],
  },
  experience: {
    label: "Experience",
    singular: "experience",
    description: "Your jobs, on the timeline. Durations are worked out from the months.",
    kind: "collection",
    preview: "/home#experience",
    subtitle: ["role"],
    image: ["logo"],
    fields: [
      f("company", "Company name", "text", { ...req, half: true }),
      f("role", "Job designation", "text", { ...req, half: true }),
      f("start", "Start month and year", "month", { ...req, half: true }),
      f("end", "End month and year", "month", { ...req, half: true }),
      f("employmentType", "Employment type", "select", {
        options: [{ value: "", label: "Not shown" }, ...["Full-time", "Part-time", "Freelance", "Contract", "Internship"].map((v) => ({ value: v, label: v }))],
      }),
      f("duties", "Responsibilities", "list", { max: 20 }),
      f("description", "Description", "textarea"),
      f("logo", "Company logo", "image"),
    ],
  },
  education: {
    label: "Education",
    singular: "education",
    description: "Your degrees and colleges, on the same timeline.",
    kind: "collection",
    preview: "/home#education",
    subtitle: ["college"],
    image: ["logo", "photo"],
    fields: [
      f("degree", "Degree", "text", { ...req, half: true }),
      f("specialization", "Specialization", "text", { half: true }),
      f("college", "College name", "text", req),
      f("startYear", "Start year", "year", { ...req, half: true }),
      f("endYear", "End year", "year", { half: true, help: "Empty while you are still studying." }),
      f("scoreType", "Result shown as", "select", { half: true, options: [{ value: "cgpa", label: "CGPA out of 10" }, { value: "percent", label: "Percentage" }] }),
      f("score", "Result", "text", { half: true, placeholder: "8", help: "Empty: no result is shown." }),
      f("description", "Description", "textarea"),
      f("photo", "College photo", "image", { half: true }),
      f("logo", "College logo", "image", { half: true }),
    ],
  },
  skills: {
    label: "Skills",
    singular: "skill",
    description: "Skills are grouped by category, in this order.",
    kind: "collection",
    preview: "/home#skills",
    groupBy: "category",
    subtitle: ["category", "description"],
    image: ["image"],
    fields: [
      f("name", "Skill name", "text", { ...req, half: true }),
      f("category", "Category", "text", { ...req, half: true, placeholder: "Graphic Design" }),
      f("description", "Description", "textarea", { help: "A small line under the skill." }),
      f("icon", "Icon", "icon"),
      f("image", "Custom image", "image", { help: "Used instead of the icon." }),
    ],
  },
  tools: {
    label: "Software tools",
    singular: "software tool",
    description: "The programs you work with.",
    kind: "collection",
    preview: "/home#skills",
    subtitle: ["category", "description"],
    image: ["image"],
    fields: [
      f("name", "Tool name", "text", { ...req, half: true }),
      f("mark", "Short mark", "text", { half: true, placeholder: "Ps", help: "Two letters, used when there is no icon or image." }),
      f("category", "Category", "text", { half: true }),
      f("description", "Description", "text", { half: true }),
      f("icon", "Icon", "icon"),
      f("image", "Custom image", "image", { help: "Used instead of the icon." }),
    ],
  },
  services: {
    label: "Services",
    singular: "service",
    description: "What you offer, as the stacked cards on the homepage.",
    kind: "collection",
    preview: "/home#services",
    subtitle: ["summary"],
    image: ["image", "thumbs"],
    fields: [
      f("title", "Service title", "text", { ...req, half: true }),
      f("href", "Link", "url", { half: true, placeholder: "/work", help: "Empty: no link." }),
      f("summary", "Description", "textarea", req),
      f("tags", "Service tags", "list", { max: 12 }),
      f("icon", "Icon", "icon"),
      f("image", "Main image", "image", { help: "Replaces the small pictures below." }),
      f("thumbs", "Small pictures", "images", { max: 3 }),
    ],
  },
  about: {
    label: "About me",
    singular: "about section",
    description: "Your biography. The photo is in Photo Manager.",
    kind: "single",
    preview: "/home#about",
    fields: [
      f("heading", "About heading", "text", { ...req, group: "Heading", half: true }),
      f("accentHeading", "About heading, lime part", "text", { group: "Heading", half: true }),
      f("name", "Name", "text", { ...req, group: "Introduction", half: true }),
      f("role", "Professional designation", "text", { ...req, group: "Introduction", half: true }),
      f("greeting", "Greeting", "text", { group: "Introduction", half: true }),
      f("paragraphs", "Biography", "paragraphs", { ...req, group: "Biography", max: 12, help: "The first one is the large introduction; the others follow it." }),
      f("summary", "Career summary", "textarea", { group: "Biography" }),
      f("highlights", "Specialization", "list", { group: "Details", max: 8, help: "These words are also highlighted in the biography." }),
      f("approach", "Design approach", "list", { group: "Details", max: 8 }),
      f("socialLinks", "Social links", "links", { group: "Links", max: 8, help: "Empty: the profiles from Contact." }),
      f("signature", "Signature image", "image", { group: "Signature", help: "Empty: your name in handwriting." }),
    ],
  },
  contact: {
    label: "Contact",
    singular: "contact section",
    description: "Your public contact details. The email you sign in with is separate and never shown.",
    kind: "single",
    preview: "/home#contact",
    fields: [
      f("eyebrow", "Small label", "text", { group: "Text", half: true }),
      f("availability", "Availability status", "text", { group: "Text", half: true, placeholder: "Available for freelance work", help: "Empty: not shown." }),
      f("heading", "Contact heading", "text", { ...req, group: "Text" }),
      f("text", "Contact description", "textarea", { group: "Text" }),
      f("emailLabel", "Email button label", "text", { group: "Buttons", half: true, help: "Empty: no button." }),
      f("resumeLabel", "Resume button label", "text", { group: "Buttons", half: true, help: "Empty: no button." }),
      f("email", "Public email address", "email", { group: "Contact methods", half: true }),
      f("phone", "Mobile number", "phone", { group: "Contact methods", half: true }),
      f("whatsapp", "WhatsApp number", "phone", { group: "Contact methods", half: true, placeholder: "+91 …", help: "With the country code." }),
      f("linkedin", "LinkedIn", "url", { group: "Contact methods", half: true, placeholder: "https://" }),
      f("instagram", "Instagram", "url", { group: "Contact methods", half: true, placeholder: "https://" }),
      f("behance", "Behance", "url", { group: "Contact methods", half: true, placeholder: "https://" }),
      f("socialLinks", "More social links", "links", { group: "Contact methods", max: 10, placeholder: "Dribbble | https://…" }),
    ],
  },
  resume: {
    label: "Resume",
    singular: "resume",
    description: "The PDF behind the Download resume button.",
    kind: "single",
    preview: "/home#contact",
    fields: [f("name", "File name visitors get", "text", req), f("url", "Resume PDF", "pdf", req)],
  },
  labels: {
    label: "Section headings",
    singular: "section headings",
    description: "The headings and small labels around the site.",
    kind: "single",
    preview: "/home",
    fields: [
      f("workTitle", "Selected work: heading", "text", { ...req, group: "Homepage", half: true }),
      f("workAccent", "Selected work: lime part", "text", { group: "Homepage", half: true }),
      f("workLink", "Selected work: link", "text", { group: "Homepage" }),
      f("servicesTitle", "Services: heading", "textarea", { ...req, group: "Homepage" }),
      f("servicesAccent", "Services: lime part", "text", { group: "Homepage", half: true }),
      f("servicesLabel", "Services: small label", "text", { group: "Homepage", half: true }),
      f("videosTitle", "Videos: heading", "text", { ...req, group: "Homepage", half: true }),
      f("videosAccent", "Videos: lime part", "text", { group: "Homepage", half: true }),
      f("experienceTitle", "Experience: heading", "text", { ...req, group: "Homepage", half: true }),
      f("projectsLink", "Experience: link to the projects", "text", { group: "Homepage", half: true }),
      f("educationTitle", "Education: heading", "text", { ...req, group: "Homepage", half: true }),
      f("skillsTitle", "Skills: heading", "text", { ...req, group: "Homepage", half: true }),
      f("toolsTitle", "Software tools: heading", "text", { ...req, group: "Homepage", half: true }),
      f("specializationTitle", "About: specialization heading", "text", { group: "Homepage", half: true }),
      f("approachTitle", "About: design approach heading", "text", { group: "Homepage", half: true }),
      f("worksTitle", "Work page: heading", "text", { ...req, group: "Work page", half: true }),
      f("worksAccent", "Work page: lime part", "text", { group: "Work page", half: true }),
      f("worksText", "Work page: introduction", "textarea", { group: "Work page" }),
      f("libraryTitle", "Library: heading", "text", { ...req, group: "Work page", half: true }),
      f("libraryAccent", "Library: lime part", "text", { group: "Work page", half: true }),
      f("libraryLabel", "Library: small label", "text", { group: "Work page" }),
    ],
  },
  footer: {
    label: "Footer",
    singular: "footer",
    description: "The compact footer on every page.",
    kind: "single",
    preview: "/home#contact",
    fields: [
      f("name", "Footer name", "text", { ...req, group: "Identity", half: true }),
      f("role", "Professional designation", "text", { group: "Identity", half: true }),
      f("copyright", "Copyright text", "text", { group: "Identity", help: "{year} is always the current year." }),
      f("navigation", "Navigation links", "links", { group: "Links", max: 12, placeholder: "Work | /work", help: "Empty: the same links as the public menu." }),
      f("selectedWork", "Selected work links", "links", { group: "Links", max: 10, help: "Empty: your published projects, always up to date." }),
      f("socialLinks", "Social links", "links", { group: "Links", max: 8, help: "Empty: the profiles from Contact." }),
      f("navigationTitle", "Heading above the navigation", "text", { group: "Headings", half: true }),
      f("workTitle", "Heading above the projects", "text", { group: "Headings", half: true }),
      f("contactTitle", "Heading above the contact details", "text", { group: "Headings", half: true }),
      f("email", "Email", "email", { group: "Contact details", half: true, help: "Empty: the email from Contact." }),
      f("phone", "Phone", "phone", { group: "Contact details", half: true, help: "Empty: the number from Contact." }),
    ],
  },
  settings: {
    label: "Website settings",
    singular: "website settings",
    description: "Titles for search engines, logo, public menu, and which sections show.",
    kind: "single",
    preview: "/home",
    fields: [
      f("siteName", "Website title", "text", { ...req, group: "Identity", help: "Added to the browser tab title of every page." }),
      f("logo", "Logo", "image", { group: "Identity", half: true, help: "Replaces the RK. monogram in the menu." }),
      f("favicon", "Favicon", "image", { group: "Identity", half: true, help: "A square image. Empty: the original icon." }),
      f("title", "SEO title", "text", { ...req, group: "Search and sharing" }),
      f("description", "SEO description", "textarea", { ...req, group: "Search and sharing" }),
      f("ogImage", "Sharing (Open Graph) image", "image", { group: "Search and sharing", help: "Shown when the site is shared. Empty: the original card." }),
      f("navigation", "Public menu", "links", { ...req, group: "Menu", max: 8, placeholder: "Work | /home#work", help: "Links to hidden sections are left out automatically." }),
      f("sectionOrder", "Homepage sections", "sections", { group: "Sections", help: "Drag to change the order. Switch a section off to hide it." }),
    ],
  },
};

export const isModule = (key: string): key is Module => Object.hasOwn(modules, key);

// ───────────── Checks ─────────────

const file = z.string().regex(/^(\/(?![/\\])[^\s\\]*|https:\/\/[^\s\\]+)$/, "Choose a file, or use a link that starts with https://");
const eachLine = (check: (line: string) => boolean, message: string) => z.string().refine((v) => lines(v).every(check), message);
const isFile = (line: string) => file.safeParse(line).success;

const typeChecks: Partial<Record<FieldType, z.ZodType<string>>> = {
  image: file,
  video: file,
  pdf: file,
  images: eachLine(isFile, "One of the files has an invalid address."),
  videos: eachLine(isFile, "One of the videos has an invalid address."),
  links: eachLine((l) => { const [p] = pairs(l); return !!p.label && isLink(p.value); }, "Give every link a name and an address that starts with https:// or /"),
  pairs: eachLine((l) => { const [p] = pairs(l); return !!p.label && !!p.value; }, "Fill in both parts of every row."),
  url: z.string().refine(isLink, "Use an address that starts with https:// or /"),
  email: z.email("Enter a valid email address."),
  phone: z.string().regex(/^\+?\d[\d\s().-]{5,23}$/, "Use digits and spaces, with an optional + at the start."),
  color: z.string().regex(/^#[0-9a-f]{6}$/i, "Use a colour such as #C6F432."),
  slug: z.string().max(80, "Keep this under 80 characters.").regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Use small letters, numbers and hyphens, such as my-project."),
  year: z.string().regex(/^(19|20)\d{2}$/, "Enter a year such as 2023."),
  boolean: z.enum(["true", "false"]),
};
const listTypes: FieldType[] = ["list", "paragraphs", "links", "pairs", "images", "videos"];
const MAX = 20000;

export type Checked = { values: Values; errors: Values; ok: boolean };

/**
 * Cleans and checks a record. Unknown fields are dropped. Required fields only matter when
 * publishing; the first field (the record's name) always does.
 */
export function checkValues(module: Module, raw: Record<string, unknown>, publish: boolean): Checked {
  const { fields } = modules[module];
  const values: Values = {};
  const errors: Values = {};
  for (const [i, field] of fields.entries()) {
    const given = raw[field.key];
    let value = typeof given === "string" ? given.replace(/\r\n?/g, "\n").trim() : "";
    if (listTypes.includes(field.type)) value = lines(value).join("\n");
    values[field.key] = value;
    if (!value) {
      if (field.required && (publish || i === 0)) errors[field.key] = `${field.label} is needed${publish && i > 0 ? " before publishing" : ""}.`;
      continue;
    }
    if (value.length > MAX) errors[field.key] = `Keep this under ${MAX} characters.`;
    else if (field.max && lines(value).length > field.max) errors[field.key] = `Use ${field.max} at most.`;
    else if (field.type === "select" && !field.options?.some((o) => o.value === value)) errors[field.key] = "Choose one of the options.";
    else {
      const result = typeChecks[field.type]?.safeParse(value);
      if (result && !result.success) errors[field.key] = result.error.issues[0]?.message ?? "Check this value.";
    }
  }

  if (module === "settings") values.hiddenSections = typeof raw.hiddenSections === "string" ? lines(raw.hiddenSections).join("\n") : "";
  if (module === "experience") {
    const month = (key: "start" | "end") => {
      if (!values[key] || (key === "end" && values.end === PRESENT)) return null;
      try {
        return parseMonth(values[key]);
      } catch {
        errors[key] = "Choose both a month and a year.";
        return null;
      }
    };
    const from = month("start");
    const to = month("end");
    if (from !== null && to !== null && to < from) errors.end = "The end is before the start.";
  }
  if (module === "education") {
    const top = values.scoreType === "percent" ? 100 : 10;
    if (values.score && !(/^\d+(\.\d+)?$/.test(values.score) && Number(values.score) <= top)) errors.score = `Enter a number from 0 to ${top}.`;
    if (values.startYear && values.endYear && values.endYear < values.startYear) errors.endYear = "The end is before the start.";
  }
  return { values, errors, ok: Object.keys(errors).length === 0 };
}

/** A photo and its placement in its frame. An empty `url` is the original photo. */
export function checkPhoto(key: string, raw: Record<string, unknown>): Checked {
  const slot = photoSlots.find((s) => s.key === key);
  const number = (key: string, min: number, max: number, rest: number) => {
    const n = raw[key] === "" || raw[key] == null ? rest : Number(raw[key]);
    return String(Number.isFinite(n) ? Math.round(Math.min(max, Math.max(min, n)) * 100) / 100 : rest);
  };
  const url = typeof raw.url === "string" ? raw.url.trim() : "";
  const values: Values = {
    url,
    x: number("x", 0, 100, slot?.x ?? 50),
    y: number("y", 0, 100, slot?.y ?? 50),
    zoom: number("zoom", 1, 3, 1),
    fit: raw.fit === "cover" || raw.fit === "contain" ? raw.fit : "",
    hidden: raw.hidden === "true" ? "true" : "false",
    alt: typeof raw.alt === "string" ? raw.alt.trim().slice(0, 300) : "",
  };
  const errors: Values = url && !isFile(url) ? { url: "Choose a photo." } : {};
  return { values, errors, ok: !errors.url };
}

/** The name of a record, for lists and messages. */
export function titleOf(module: string, values: Values | null | undefined, key = "") {
  if (module === "photo") return photoSlots.find((s) => s.key === key)?.label ?? "Photo";
  if (!isModule(module)) return module;
  const def = modules[module];
  return def.kind === "single" ? def.label : values?.[def.fields[0].key] || `Untitled ${def.singular}`;
}
