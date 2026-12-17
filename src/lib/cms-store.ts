import { isModule, modules, titleOf } from "./cms-schema";
import type { Values } from "./content-fields";
import { db } from "./db";

/** Reading for the admin pages. Every caller has already checked the session. */
export type Entry = {
  id: string;
  module: string;
  key: string;
  draft: Values;
  published: Values | null;
  hidden: boolean;
  deletedAt: string | null;
  /** Also the revision a save is checked against. */
  updatedAt: string;
};

type Row = Awaited<ReturnType<typeof db.contentEntry.findMany>>[number];
export const toEntry = (row: Row): Entry => ({
  id: row.id,
  module: row.module,
  key: row.key,
  draft: row.draft as Values,
  published: row.published as Values | null,
  hidden: row.hidden,
  deletedAt: row.deletedAt?.toISOString() ?? null,
  updatedAt: row.updatedAt.toISOString(),
});

export async function listEntries(module: string) {
  const rows = await db.contentEntry.findMany({ where: { module, deletedAt: null }, orderBy: [{ displayOrder: "asc" }, { id: "asc" }] });
  return rows.map(toEntry);
}

export type Usage = { label: string; title: string; href: string; inTrash: boolean };

/** Finds where a file is used, in drafts and in what is published. */
export async function usageIndex() {
  const rows = await db.contentEntry.findMany({ where: { module: { not: "migration" } } });
  const entries = rows.map((row) => ({ text: JSON.stringify([row.draft, row.published]), row }));
  return (url: string): Usage[] =>
    entries
      .filter((e) => e.text.includes(url))
      .map(({ row }) => {
        const def = isModule(row.module) ? modules[row.module] : null;
        return {
          label: def?.label ?? "Photo Manager",
          title: titleOf(row.module, row.draft as Values, row.key),
          href: row.deletedAt ? "/admin/trash" : row.module === "photo" ? "/admin/photos" : `/admin/${row.module}${def?.kind === "collection" ? `?edit=${row.id}` : ""}`,
          inTrash: row.deletedAt !== null,
        };
      });
}

export type MediaItem = {
  id: string;
  url: string;
  name: string;
  alt: string;
  mime: string;
  size: number;
  width: number | null;
  height: number | null;
  createdAt: string;
  uses: Usage[];
};

export async function listMedia(): Promise<MediaItem[]> {
  const [assets, usage] = await Promise.all([db.mediaAsset.findMany({ orderBy: { createdAt: "desc" } }), usageIndex()]);
  return assets.map((a) => ({
    id: a.id,
    url: a.url,
    name: a.name,
    alt: a.alt,
    mime: a.mime,
    size: a.size,
    width: a.width,
    height: a.height,
    createdAt: a.createdAt.toISOString(),
    uses: usage(a.url),
  }));
}
