import type { Metadata } from "next";
import { Trash } from "@/components/admin/Trash";
import { requireAdmin } from "@/lib/admin-session";
import { isModule, modules, titleOf } from "@/lib/cms-schema";
import { toEntry } from "@/lib/cms-store";
import { db } from "@/lib/db";

/** Always read fresh from the database; a skeleton shows meanwhile. */
export const instant = false;

export const metadata: Metadata = { title: "Trash" };

export default async function Page() {
  await requireAdmin();
  const rows = await db.contentEntry.findMany({ where: { deletedAt: { not: null } }, orderBy: { deletedAt: "desc" } });
  const items = rows.map(toEntry).map((e) => ({
    id: e.id,
    title: titleOf(e.module, e.draft, e.key),
    kind: isModule(e.module) ? modules[e.module].singular : e.module,
    href: `/admin/${e.module}`,
    deletedAt: e.deletedAt!,
  }));
  return <Trash items={items} />;
}
