import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { stat } from "node:fs/promises";
import { join } from "node:path";
import { Collection } from "@/components/admin/Collection";
import { EntryForm } from "@/components/admin/EntryForm";
import { ResumePanel } from "@/components/admin/ResumePanel";
import { PageHead } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin-session";
import { isModule, modules } from "@/lib/cms-schema";
import { listEntries } from "@/lib/cms-store";
import { db } from "@/lib/db";
import { toMonth } from "@/lib/duration";

/** Always read fresh from the database; a skeleton shows meanwhile. */
export const instant = false;

type Props = { params: Promise<{ module: string }>; searchParams: Promise<{ edit?: string | string[]; new?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { module } = await params;
  return { title: isModule(module) ? modules[module].label : "Not found" };
}

/** The resume that came with the website is a file in /public, not an upload. */
async function resumeSize(url: string) {
  const asset = await db.mediaAsset.findFirst({ where: { url }, select: { size: true } });
  if (asset) return asset.size;
  if (url !== "/Ranjith_Kumar_Resume.pdf") return null;
  return stat(join(process.cwd(), "public", "Ranjith_Kumar_Resume.pdf")).then((s) => s.size, () => null);
}

/** Every editable section: a list with a form beside it, or a single form. */
export default async function Page({ params, searchParams }: Props) {
  await requireAdmin();
  const { module } = await params;
  if (!isModule(module)) notFound();
  const def = modules[module];
  const [entries, projects] = await Promise.all([listEntries(module), module === "artwork" || module === "projects" ? listEntries("projects") : []]);
  const context = { today: toMonth(new Date()), projects: projects.map((p) => ({ slug: (p.published ?? p.draft).slug, title: p.draft.title })) };

  if (def.kind === "collection") {
    const query = await searchParams;
    const edit = typeof query.edit === "string" ? query.edit : undefined;
    return <Collection key={`${module}-${edit ?? ""}-${query.new ?? ""}`} module={module} entries={entries} context={context} edit={edit} create={query.new === "1"} />;
  }

  const entry = entries[0] ?? null;
  const file = module === "resume" ? (entry?.draft.url ?? "") : "";
  return (
    <>
      <PageHead title={def.label} text={def.description} />
      {module === "resume" && <ResumePanel entry={entry} size={file ? await resumeSize(file) : null} />}
      <EntryForm key={module === "resume" ? String(Boolean(file)) : module} module={module} entry={entry} context={context} page />
    </>
  );
}
