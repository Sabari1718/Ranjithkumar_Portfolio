"use server";

import { randomUUID } from "node:crypto";
import { refresh, updateTag } from "next/cache";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { getAdmin } from "@/lib/admin-session";
import { checkPhoto, checkValues, isModule, modules, titleOf } from "@/lib/cms-schema";
import { listMedia, usageIndex, type MediaItem } from "@/lib/cms-store";
import { photoSlots, type Values } from "@/lib/content-fields";
import { db } from "@/lib/db";
import { destroyFile } from "@/lib/media-files";
import { CONTENT_TAG } from "@/lib/published";

/** What every action answers. `errors` is keyed by field; `revision` is for the next save. */
export type Result = { ok: boolean; message: string; errors?: Values; id?: string; revision?: string };

type Tx = Prisma.TransactionClient;
type Admin = NonNullable<Awaited<ReturnType<typeof getAdmin>>>;

/** A problem to show as it is. */
class Refused extends Error {
  constructor(message: string, readonly errors?: Values) {
    super(message);
  }
}

/** Checks the session before anything else, and turns every failure into a truthful answer. */
async function guard(run: (admin: Admin) => Promise<Result>): Promise<Result> {
  try {
    const admin = await getAdmin();
    if (!admin) return { ok: false, message: "Your session has ended. Sign in again, then retry." };
    const result = await run(admin);
    refresh();
    return result;
  } catch (error) {
    if (error instanceof Refused) return { ok: false, message: error.message, errors: error.errors };
    console.error("[cms]", error);
    if (error instanceof Prisma.PrismaClientInitializationError) return { ok: false, message: "The database cannot be reached. Nothing was changed." };
    return { ok: false, message: "Something went wrong on the server. Nothing was changed." };
  }
}

const log = (tx: Tx, admin: Admin, action: string, subject: string) => tx.auditLog.create({ data: { actorId: admin.userId, action, subject: subject.slice(0, 300) } });
const json = (values: Values) => values as Prisma.InputJsonObject;
const id = z.string().min(1).max(60);

// ───────────── Saving ─────────────

const saveInput = z.object({
  module: z.string().max(40),
  id: id.optional(),
  /** Photo place, for module "photo". */
  key: z.string().max(40).optional(),
  values: z.record(z.string(), z.string().max(40_000)),
  publish: z.boolean(),
  /** `updatedAt` of the record when it was opened. */
  revision: z.string().max(40).optional(),
});

/** Two projects can never share an address. */
async function checkSlug(tx: Tx, slug: string, own?: string) {
  if (!slug) return; // A draft without an address yet.
  const rows = await tx.contentEntry.findMany({ where: { module: "projects", deletedAt: null, ...(own ? { id: { not: own } } : {}) }, select: { draft: true, published: true } });
  if (rows.some((r) => (r.draft as Values).slug === slug || (r.published as Values | null)?.slug === slug))
    throw new Refused("Another project already uses this web address.", { slug: "Another project already uses this web address." });
}

/** A project's new address, everywhere the old one is used. */
async function moveProject(tx: Tx, from: string, to: string) {
  const path = new RegExp(`/work/${from}(?![a-z0-9-])`, "g");
  const rows = await tx.contentEntry.findMany({ where: { module: { in: ["artwork", "services", "footer", "settings"] } } });
  for (const row of rows) {
    const move = (values: Values | null) =>
      values && Object.fromEntries(Object.entries(values).map(([k, v]) => [k, row.module === "artwork" && k === "project" && v === from ? to : v.replace(path, `/work/${to}`)]));
    const draft = move(row.draft as Values)!;
    const live = move(row.published as Values | null);
    if (JSON.stringify([draft, live]) === JSON.stringify([row.draft, row.published])) continue;
    await tx.contentEntry.update({ where: { id: row.id }, data: { draft: json(draft), ...(live ? { published: json(live) } : {}) } });
  }
}

export async function saveEntry(raw: z.input<typeof saveInput>): Promise<Result> {
  return guard(async (admin) => {
    const input = saveInput.safeParse(raw);
    if (!input.success) throw new Refused("This form could not be read. Reload the page and try again.");
    const { module, publish } = input.data;
    const photo = module === "photo";
    if (photo ? !photoSlots.some((s) => s.key === input.data.key) : !isModule(module)) throw new Refused("Unknown section.");

    const checked = photo ? checkPhoto(input.data.key!, input.data.values) : checkValues(module as Exclude<typeof module, "photo"> & keyof typeof modules, input.data.values, publish);
    if (!checked.ok) throw new Refused("Check the highlighted fields.", checked.errors);
    const { values } = checked;
    const single = !photo && modules[module as keyof typeof modules].kind === "single";

    const saved = await db.$transaction(async (tx) => {
      const where = photo ? { module, key: input.data.key } : single ? { module, deletedAt: null } : input.data.id ? { module, id: input.data.id, deletedAt: null } : null;
      const row = where && (await tx.contentEntry.findFirst({ where, orderBy: { displayOrder: "asc" } }));
      if (input.data.id && !row) throw new Refused("This item no longer exists. It may have been deleted in another window.");
      if (row && input.data.revision && row.updatedAt.toISOString() !== input.data.revision)
        throw new Refused("This was changed in another window since you opened it. Reload the page to get the latest version, then make your change again.");
      if (module === "projects") {
        await checkSlug(tx, values.slug || "", row?.id);
        const before = row && (((row.published ?? row.draft) as Values).slug ?? "");
        if (before && values.slug && before !== values.slug && (publish || !row.published)) await moveProject(tx, before, values.slug);
      }
      const data = { draft: json(values), ...(publish ? { published: json(values) } : {}) };
      let entry;
      if (row) entry = await tx.contentEntry.update({ where: { id: row.id }, data });
      else {
        // The newest job or degree goes first; everything else is added at the end.
        const first = module === "experience" || module === "education";
        const edge = await tx.contentEntry.aggregate({ where: { module }, _max: { displayOrder: true }, _min: { displayOrder: true } });
        const displayOrder = first ? (edge._min.displayOrder ?? 1) - 1 : (edge._max.displayOrder ?? -1) + 1;
        entry = await tx.contentEntry.create({ data: { module, key: input.data.key ?? randomUUID(), displayOrder, ...data } });
      }
      await log(tx, admin, publish ? "Published" : row ? "Saved draft" : "Added", titleOf(module, values, entry.key));
      return entry;
    });

    if (publish) updateTag(CONTENT_TAG);
    return {
      ok: true,
      message: publish ? (saved.hidden ? "Published, but it is hidden from visitors" : "Published. Visitors see it now") : "Draft saved. Visitors do not see it yet",
      id: saved.id,
      revision: saved.updatedAt.toISOString(),
    };
  });
}

// ───────────── One record ─────────────

const ops = ["publish", "unpublish", "hide", "show", "duplicate", "discard", "trash", "restore", "purge"] as const;
export type Op = (typeof ops)[number];

/** A free address based on `slug`: my-project, my-project-2, … */
async function freeSlug(tx: Tx, slug: string, own: string) {
  for (let n = 1; ; n++) {
    const next = n === 1 ? slug : `${slug}-${n}`;
    try {
      await checkSlug(tx, next, own);
      return next;
    } catch (error) {
      if (!(error instanceof Refused)) throw error;
    }
  }
}

export async function entryAction(raw: { id: string; op: Op }): Promise<Result> {
  return guard(async (admin) => {
    const input = z.object({ id, op: z.enum(ops) }).safeParse(raw);
    if (!input.success) throw new Refused("Unknown action.");
    const { op } = input.data;

    const result = await db.$transaction(async (tx): Promise<Result> => {
      const row = await tx.contentEntry.findUnique({ where: { id: input.data.id } });
      if (!row || !isModule(row.module)) throw new Refused("This item no longer exists.");
      const trashed = op === "restore" || op === "purge";
      if (trashed !== (row.deletedAt !== null)) throw new Refused(trashed ? "This item is not in the trash." : "This item is in the trash. Restore it first.");
      const def = modules[row.module];
      if (def.kind === "single" && op !== "publish" && op !== "discard") throw new Refused("This section cannot be removed. Hide it in Website settings instead.");
      const draft = row.draft as Values;
      const name = titleOf(row.module, draft, row.key);
      const set = (data: Prisma.ContentEntryUpdateInput) => tx.contentEntry.update({ where: { id: row.id }, data });

      switch (op) {
        case "publish": {
          const { ok, errors, values } = checkValues(row.module, draft, true);
          if (!ok) throw new Refused(`“${name}” is not complete yet. Open it and fill in the highlighted fields.`, errors);
          if (row.module === "projects") {
            await checkSlug(tx, values.slug, row.id);
            const before = (row.published as Values | null)?.slug;
            if (before && before !== values.slug) await moveProject(tx, before, values.slug);
          }
          await set({ draft: json(values), published: json(values) });
          await log(tx, admin, "Published", name);
          return { ok: true, message: `“${name}” is published` };
        }
        case "unpublish":
          await set({ published: Prisma.DbNull });
          await log(tx, admin, "Unpublished", name);
          return { ok: true, message: `“${name}” is a draft again. Visitors no longer see it` };
        case "hide":
        case "show":
          await set({ hidden: op === "hide" });
          await log(tx, admin, op === "hide" ? "Hid" : "Showed", name);
          return { ok: true, message: op === "hide" ? `“${name}” is hidden from visitors` : row.published ? `Visitors see “${name}” again` : `“${name}” will show once it is published` };
        case "discard":
          if (!row.published) throw new Refused("This was never published, so there is nothing to go back to.");
          await set({ draft: json(row.published as Values) });
          await log(tx, admin, "Discarded changes to", name);
          return { ok: true, message: "Back to the published version" };
        case "duplicate": {
          const title = def.fields[0].key;
          const values = { ...draft, [title]: `${draft[title]} (copy)` };
          if (row.module === "projects") values.slug = await freeSlug(tx, `${draft.slug || "project"}-copy`, row.id);
          await tx.contentEntry.updateMany({ where: { module: row.module, displayOrder: { gt: row.displayOrder } }, data: { displayOrder: { increment: 1 } } });
          const copy = await tx.contentEntry.create({ data: { module: row.module, key: randomUUID(), draft: json(values), displayOrder: row.displayOrder + 1 } });
          await log(tx, admin, "Duplicated", name);
          return { ok: true, message: `Copied as “${values[title]}”. The copy is a draft`, id: copy.id };
        }
        case "trash":
          await set({ deletedAt: new Date() });
          await log(tx, admin, "Deleted", name);
          return { ok: true, message: `“${name}” was deleted. You can restore it from the trash` };
        case "restore": {
          const data: Prisma.ContentEntryUpdateInput = { deletedAt: null };
          if (row.module === "projects") {
            const slug = await freeSlug(tx, draft.slug, row.id);
            if (slug !== draft.slug) {
              data.draft = json({ ...draft, slug });
              if (row.published) data.published = json({ ...(row.published as Values), slug });
            }
          }
          await set(data);
          await log(tx, admin, "Restored", name);
          return { ok: true, message: `“${name}” is back` };
        }
        case "purge":
          await tx.contentEntry.delete({ where: { id: row.id } });
          await log(tx, admin, "Deleted for good", name);
          return { ok: true, message: `“${name}” was deleted for good` };
      }
    });
    if (op !== "duplicate" && op !== "discard" && op !== "purge") updateTag(CONTENT_TAG);
    return result;
  });
}

/** Puts the given records in this order. Others of the same module keep their places. */
export async function reorder(raw: { module: string; ids: string[] }): Promise<Result> {
  return guard(async (admin) => {
    const input = z.object({ module: z.string(), ids: z.array(id).min(1).max(500) }).safeParse(raw);
    if (!input.success || !isModule(input.data.module)) throw new Refused("The new order could not be read.");
    const { module, ids } = input.data;
    await db.$transaction(async (tx) => {
      const rows = await tx.contentEntry.findMany({ where: { module }, orderBy: [{ displayOrder: "asc" }, { id: "asc" }], select: { id: true, displayOrder: true } });
      const moving = new Set(ids);
      if (moving.size !== ids.length || ids.some((i) => !rows.some((r) => r.id === i))) throw new Refused("The list has changed. Reload the page and try again.");
      const queue = [...ids];
      const order = rows.map((r) => (moving.has(r.id) ? queue.shift()! : r.id));
      for (const [i, entryId] of order.entries())
        if (rows.find((r) => r.id === entryId)!.displayOrder !== i) await tx.$executeRaw`UPDATE "ContentEntry" SET "displayOrder" = ${i} WHERE "id" = ${entryId}`;
      await log(tx, admin, "Reordered", modules[module].label);
    });
    updateTag(CONTENT_TAG);
    return { ok: true, message: "New order saved. Visitors see it now" };
  });
}

// ───────────── Media ─────────────

export async function renameMedia(raw: { id: string; name: string; alt: string }): Promise<Result> {
  return guard(async (admin) => {
    const input = z.object({ id, name: z.string().trim().min(1, "Enter a name.").max(240), alt: z.string().trim().max(300) }).safeParse(raw);
    if (!input.success) throw new Refused("Enter a name.", { name: "Enter a name." });
    const { count } = await db.mediaAsset.updateMany({ where: { id: input.data.id }, data: { name: input.data.name, alt: input.data.alt } });
    if (!count) throw new Refused("This file no longer exists.");
    await log(db, admin, "Renamed a file to", input.data.name);
    return { ok: true, message: "File details saved" };
  });
}

export async function deleteMedia(raw: { id: string }): Promise<Result> {
  return guard(async (admin) => {
    const asset = await db.mediaAsset.findUnique({ where: { id: id.parse(raw.id) } });
    if (!asset) throw new Refused("This file no longer exists.");
    const uses = (await usageIndex())(asset.url).filter((u) => !u.inTrash);
    if (uses.length) throw new Refused(`“${asset.name}” is in use: ${uses.map((u) => `${u.label}, ${u.title}`).join("; ")}. Replace or remove it there first.`);
    await destroyFile(asset);
    await log(db, admin, "Deleted the file", asset.name);
    return { ok: true, message: `“${asset.name}” was deleted` };
  });
}

/** The media library, for the file picker. Null when the session has ended. */
export async function loadMedia(): Promise<MediaItem[] | null> {
  return (await getAdmin()) ? listMedia() : null;
}

/** Takes the resume off the site and deletes its uploaded file when nothing else uses it. */
export async function deleteResume(): Promise<Result> {
  return guard(async (admin) => {
    const row = await db.contentEntry.findFirst({ where: { module: "resume", deletedAt: null } });
    if (!row) throw new Refused("There is no resume to delete.");
    const urls = [row.draft, row.published].map((v) => (v as Values | null)?.url).filter((u): u is string => Boolean(u));
    await db.contentEntry.update({ where: { id: row.id }, data: { draft: json({ name: "", url: "" }), published: Prisma.DbNull } });
    const usage = await usageIndex();
    for (const asset of await db.mediaAsset.findMany({ where: { url: { in: urls } } })) if (!usage(asset.url).length) await destroyFile(asset);
    await log(db, admin, "Deleted", "Resume");
    updateTag(CONTENT_TAG);
    return { ok: true, message: "The resume is deleted. Its button is gone from the website" };
  });
}
