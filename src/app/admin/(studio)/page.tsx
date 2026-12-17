import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, Briefcase, Clapperboard, Database, FolderKanban, GraduationCap, HardDrive, Images, Plus, Shapes, SquareUserRound } from "lucide-react";
import { StatusBadge, statusOf } from "@/components/admin/status";
import { PageHead } from "@/components/admin/ui";
import { fileSize } from "@/components/admin/file-size";
import { When } from "@/components/admin/When";
import { requireAdmin } from "@/lib/admin-session";
import { isModule, modules, titleOf } from "@/lib/cms-schema";
import { toEntry } from "@/lib/cms-store";
import { db } from "@/lib/db";
import { usesCloudinary } from "@/lib/media-files";

/** Always read fresh from the database; a skeleton shows meanwhile. */
export const instant = false;

export const metadata: Metadata = { title: "Dashboard" };

const counted = [
  { module: "projects", icon: FolderKanban },
  { module: "videos", icon: Clapperboard },
  { module: "experience", icon: Briefcase },
  { module: "education", icon: GraduationCap },
  { module: "skills", icon: Shapes },
] as const;
const quick = [
  { href: "/admin/projects?new=1", label: "New project", icon: Plus },
  { href: "/admin/videos?new=1", label: "New video", icon: Plus },
  { href: "/admin/experience?new=1", label: "New experience", icon: Plus },
  { href: "/admin/photos", label: "Change a photo", icon: SquareUserRound },
  { href: "/admin/media", label: "Upload files", icon: Images },
];

/** What is live, what still waits to be published, and what happened last. */
export default async function Dashboard() {
  await requireAdmin();
  const [rows, files, activity] = await Promise.all([
    db.contentEntry.findMany({ where: { deletedAt: null, module: { not: "migration" } }, orderBy: { updatedAt: "desc" } }),
    db.mediaAsset.aggregate({ _count: true, _sum: { size: true } }),
    db.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 8 }),
  ]);
  const entries = rows.map(toEntry);
  const waiting = entries.filter((e) => ["changed", "draft"].includes(statusOf(e)) && (e.module !== "photo" || e.published) && (e.module !== "resume" || e.draft.url));

  return (
    <>
      <PageHead title="Dashboard" text="Everything on your portfolio is edited here. Visitors only see what you publish.">
        <Link href="/admin/projects?new=1" className="ad-btn" data-kind="primary">
          <Plus size={17} /> Add new project
        </Link>
      </PageHead>

      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-5">
        {counted.map(({ module, icon: Icon }) => {
          const all = entries.filter((e) => e.module === module);
          const live = all.filter((e) => e.published && !e.hidden).length;
          return (
            <li key={module}>
              <Link href={`/admin/${module}`} className="ad-panel group block p-4 transition-[border-color,transform] duration-300 hover:-translate-y-0.5 hover:border-accent/60 sm:p-5">
                <span className="flex items-center justify-between text-muted">
                  <Icon size={18} aria-hidden="true" className="text-accent" />
                  <ArrowUpRight size={16} aria-hidden="true" className="opacity-0 transition-opacity group-hover:opacity-100" />
                </span>
                <span className="mt-4 block font-display text-3xl leading-none font-bold tracking-[-0.04em] tabular-nums">{live}</span>
                <span className="mt-1.5 block font-medium">{modules[module].label}</span>
                <span className="block text-[0.78rem] text-muted">{all.length === 0 ? "none yet" : all.length === live ? "all published" : `${all.length - live} not shown`}</span>
              </Link>
            </li>
          );
        })}
      </ul>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1.35fr_1fr]">
        <section className="ad-panel p-5 sm:p-6">
          <h2 className="font-display text-lg font-semibold tracking-[-0.02em]">Waiting to be published</h2>
          {waiting.length === 0 ? (
            <p className="mt-3 text-muted">Nothing. The website shows your latest version of everything.</p>
          ) : (
            <ul className="mt-3 divide-y divide-[var(--ad-edge)]">
              {waiting.slice(0, 8).map((e) => {
                const def = isModule(e.module) ? modules[e.module] : null;
                return (
                  <li key={e.id}>
                    <Link href={e.module === "photo" ? "/admin/photos" : `/admin/${e.module}${def?.kind === "collection" ? `?edit=${e.id}` : ""}`} className="flex items-center gap-4 py-3 hover:text-accent">
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium">{titleOf(e.module, e.draft, e.key)}</span>
                        <span className="block text-[0.78rem] text-muted">
                          {def?.label ?? "Photo manager"}, <When iso={e.updatedAt} />
                        </span>
                      </span>
                      <StatusBadge status={statusOf(e)} />
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
          {waiting.length > 8 && <p className="mt-3 text-[0.8rem] text-muted">And {waiting.length - 8} more.</p>}
        </section>

        <section className="ad-panel p-5 sm:p-6">
          <h2 className="font-display text-lg font-semibold tracking-[-0.02em]">Quick actions</h2>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
            {quick.map(({ href, label, icon: Icon }) => (
              <li key={href}>
                <Link href={href} className="ad-btn w-full !justify-start">
                  <Icon size={16} className="text-accent" /> {label}
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className="ad-panel p-5 sm:p-6">
          <h2 className="font-display text-lg font-semibold tracking-[-0.02em]">Recent activity</h2>
          {activity.length === 0 ? (
            <p className="mt-3 text-muted">Your changes will be listed here.</p>
          ) : (
            <ul className="mt-3 space-y-2.5">
              {activity.map((a) => (
                <li key={a.id} className="flex items-baseline justify-between gap-4">
                  <span className="min-w-0 truncate">
                    {a.action === "login" ? (
                      "Signed in"
                    ) : (
                      <>
                        <span className="text-muted">{a.action}</span> {a.subject}
                      </>
                    )}
                  </span>
                  <span className="shrink-0 text-[0.78rem] text-muted">
                    <When iso={a.createdAt.toISOString()} />
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="ad-panel p-5 sm:p-6">
          <h2 className="font-display text-lg font-semibold tracking-[-0.02em]">Storage</h2>
          <ul className="mt-4 space-y-3.5">
            <li className="flex gap-3">
              <Database size={18} aria-hidden="true" className="mt-0.5 shrink-0 text-accent" />
              <span>
                PostgreSQL is connected
                <span className="block text-[0.8rem] text-muted">{entries.length} records</span>
              </span>
            </li>
            <li className="flex gap-3">
              <HardDrive size={18} aria-hidden="true" className="mt-0.5 shrink-0 text-accent" />
              <span>
                {files._count} uploaded {files._count === 1 ? "file" : "files"}
                <span className="block text-[0.8rem] text-muted">
                  {files._count > 0 && `${fileSize(files._sum.size ?? 0)}, `}new files go to {usesCloudinary() ? "Cloudinary" : "the database"}
                </span>
              </span>
            </li>
          </ul>
        </section>
      </div>
    </>
  );
}
