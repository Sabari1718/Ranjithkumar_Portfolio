import { cacheTag } from "next/cache";
import { draftMode } from "next/headers";
import type { Prisma } from "@prisma/client";
import { getAdmin } from "./admin-session";
import type { Module, PublicContent, Values } from "./content-fields";
import { db } from "./db";

/** Every change the public can see refreshes this tag. */
export const CONTENT_TAG = "portfolio-content";

const visible: Prisma.ContentEntryWhereInput = { hidden: false, deletedAt: null, module: { notIn: ["migration"] } };

async function collect(preview: boolean): Promise<PublicContent> {
  const rows = await db.contentEntry.findMany({
    where: visible,
    orderBy: [{ displayOrder: "asc" }, { id: "asc" }],
    select: { key: true, module: true, published: true, draft: preview },
  });
  const content: PublicContent = {};
  const moved = new Map<string, string>();
  for (const row of rows) {
    const live = row.published as Values | null;
    const values = preview ? (row.draft as Values) : live;
    if (!values) continue;
    (content[row.module as Module | "photo"] ??= []).push(row.module === "photo" ? { ...values, key: row.key } : values);
    if (preview && row.module === "projects" && live && live.slug !== values.slug) moved.set(live.slug, values.slug);
  }
  // Artwork points at the published address of its project.
  if (moved.size) content.artwork = content.artwork?.map((piece) => ({ ...piece, project: moved.get(piece.project) ?? piece.project }));

  // Sizes of the uploaded images that are in use.
  const text = JSON.stringify(content);
  const media = await db.mediaAsset.findMany({ where: { width: { not: null } }, select: { url: true, width: true, height: true, blur: true } });
  content.media = Object.fromEntries(
    media.filter((m) => text.includes(m.url)).map((m) => [m.url, { width: m.width!, height: m.height!, ...(m.blur ? { blurDataURL: m.blur } : {}) }]),
  );
  return content;
}

/** What visitors see. Cached until something is published. */
export async function published() {
  "use cache";
  cacheTag(CONTENT_TAG);
  return collect(false);
}

/** True while a signed-in administrator is previewing drafts. */
export async function isPreview() {
  return (await draftMode()).isEnabled && Boolean(await getAdmin());
}

/** The content of a public page: drafts for an administrator who is previewing, else what is published. */
export async function getContent() {
  return (await isPreview()) ? collect(true) : published();
}
