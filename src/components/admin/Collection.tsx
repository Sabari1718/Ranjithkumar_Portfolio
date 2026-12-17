"use client";

import * as Menu from "@radix-ui/react-dropdown-menu";
import { useRouter } from "next/navigation";
import { startTransition, useCallback, useMemo, useOptimistic, useState } from "react";
import { Copy, Eye, EyeOff, MoreHorizontal, Pencil, Plus, Search, Send, SquareArrowOutUpRight, Trash2, Undo2 } from "lucide-react";
import { toast } from "sonner";
import { entryAction, reorder, type Op } from "@/app/admin/content-actions";
import { modules, titleOf } from "@/lib/cms-schema";
import type { Entry } from "@/lib/cms-store";
import { lines, type Module, type Values } from "@/lib/content-fields";
import { employmentMonths, formatDuration } from "@/lib/duration";
import { EntryForm } from "./EntryForm";
import type { FormContext } from "./fields";
import { SortableItem, SortableList } from "./Sortable";
import { StatusBadge, statusOf, type Status } from "./status";
import { Thumb, VideoThumb } from "./Thumb";
import { Button, Drawer, EmptyState, PageHead, useConfirm } from "./ui";
import { leaveQuestion } from "./unsaved";

const filters: { key: Status | "all"; label: string }[] = [
  { key: "all", label: "All" },
  { key: "published", label: "Published" },
  { key: "changed", label: "Unpublished changes" },
  { key: "draft", label: "Drafts" },
  { key: "hidden", label: "Hidden" },
];

/** The line under a record's name. */
function describe(module: Module, v: Values, context: FormContext) {
  if (module === "experience") {
    let time = "";
    try {
      time = formatDuration(employmentMonths(v.start, v.end, context.today));
    } catch {}
    return [v.role, v.start && `${v.start} – ${v.end || "…"}`, time].filter(Boolean).join(" · ");
  }
  if (module === "education") return [v.college, v.startYear && `${v.startYear} – ${v.endYear || "Present"}`, v.score && (v.scoreType === "percent" ? `${v.score}%` : `CGPA ${v.score}`)].filter(Boolean).join(" · ");
  if (module === "projects") return [v.category, v.slug && `/work/${v.slug}`].filter(Boolean).join(" · ");
  return (modules[module].subtitle ?? []).map((key) => (key === "project" ? (context.projects?.find((p) => p.slug === v.project)?.title ?? v.project) : v[key])).filter(Boolean).join(" · ");
}

/** A list of records: search, filters, order, and every action on one of them. */
export function Collection({ module, entries, context, edit, create }: { module: Module; entries: Entry[]; context: FormContext; /** Opens this record. */ edit?: string; /** Opens the form for a new one. */ create?: boolean }) {
  const def = modules[module];
  const router = useRouter();
  const ask = useConfirm();
  const [list, setOrder] = useOptimistic(entries, (now, ids: string[]) => {
    const queue = ids.map((id) => now.find((e) => e.id === id)!);
    return now.map((e) => (ids.includes(e.id) ? queue.shift()! : e));
  });
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<Status | "all">("all");
  const [group, setGroup] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [open, setOpen] = useState<{ id: string | null } | null>(() => (create ? { id: null } : edit ? { id: edit } : null));
  const [dirty, setDirty] = useState(false);

  const groups = useMemo(() => (def.groupBy ? [...new Set(entries.map((e) => e.draft[def.groupBy!]).filter(Boolean))] : []), [entries, def.groupBy]);
  const groupName = (value: string) => (def.groupBy === "project" ? (context.projects?.find((p) => p.slug === value)?.title ?? value) : value);
  const suggestions = useMemo(() => ({ ...context, suggestions: def.groupBy && def.groupBy !== "project" ? { [def.groupBy]: groups } : {} }), [context, def.groupBy, groups]);

  const needle = query.trim().toLowerCase();
  const shown = list.filter(
    (e) => (status === "all" || statusOf(e) === status) && (!group || e.draft[def.groupBy!] === group) && (!needle || `${titleOf(module, e.draft)} ${describe(module, e.draft, context)}`.toLowerCase().includes(needle)),
  );
  const editing = open?.id ? entries.find((e) => e.id === open.id) : undefined;

  const move = (ids: string[]) =>
    startTransition(async () => {
      setOrder(ids);
      const result = await reorder({ module, ids }).catch(() => ({ ok: false, message: "The server did not answer. The order was not changed." }));
      if (result.ok) toast.success(result.message);
      else toast.error(result.message);
    });

  async function act(entry: Entry, op: Op) {
    const name = titleOf(module, entry.draft);
    if (op === "trash" && !(await ask({ title: `Delete “${name}”?`, text: entry.published ? "It disappears from the website at once. You can restore it from the trash." : "It moves to the trash, where you can restore it.", confirm: "Delete", danger: true }))) return;
    setBusy(entry.id);
    const result = await entryAction({ id: entry.id, op }).catch(() => ({ ok: false, message: "The server did not answer. Nothing was changed.", id: undefined }));
    setBusy(null);
    if (!result.ok) {
      toast.error(result.message);
      if (op === "publish") setOpen({ id: entry.id });
      return;
    }
    toast.success(result.message, op === "trash" ? { action: { label: "Undo", onClick: () => void act(entry, "restore") } } : undefined);
    if (op === "duplicate" && result.id) setOpen({ id: result.id });
  }

  const close = useCallback(async () => {
    if (dirty && !(await ask(leaveQuestion))) return;
    setDirty(false);
    setOpen(null);
    // The address may still say which record to open.
    if (edit || create) router.replace(`/admin/${module}`, { scroll: false });
  }, [dirty, ask, edit, create, module, router]);

  return (
    <>
      <PageHead title={def.label} text={def.description}>
        <Button kind="primary" onClick={() => setOpen({ id: null })}>
          <Plus size={17} /> Add new {def.singular}
        </Button>
      </PageHead>

      {entries.length > 0 && (
        <div className="mb-4 flex flex-wrap items-center gap-2.5">
          <label className="relative min-w-[13rem] flex-1 sm:max-w-sm">
            <span className="sr-only">Search {def.label.toLowerCase()}</span>
            <Search size={16} aria-hidden="true" className="absolute top-1/2 left-3.5 -translate-y-1/2 text-muted" />
            <input type="search" className="ad-input !pl-10" placeholder={`Search ${def.label.toLowerCase()}`} value={query} onChange={(e) => setQuery(e.target.value)} />
          </label>
          {groups.length > 1 && (
            <select className="ad-input !w-auto max-w-full" aria-label={`Filter by ${def.groupBy}`} value={group} onChange={(e) => setGroup(e.target.value)}>
              <option value="">All {def.groupBy === "project" ? "projects" : "categories"}</option>
              {groups.map((g) => (
                <option key={g} value={g}>
                  {groupName(g)}
                </option>
              ))}
            </select>
          )}
          <select className="ad-input !w-auto" aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value as Status | "all")}>
            {filters.map((f) => (
              <option key={f.key} value={f.key}>
                {f.label} ({f.key === "all" ? list.length : list.filter((e) => statusOf(e) === f.key).length})
              </option>
            ))}
          </select>
        </div>
      )}

      {entries.length === 0 ? (
        <EmptyState title={`No ${def.label.toLowerCase()} yet`} text={def.description}>
          <Button kind="primary" onClick={() => setOpen({ id: null })}>
            <Plus size={17} /> Add new {def.singular}
          </Button>
        </EmptyState>
      ) : shown.length === 0 ? (
        <EmptyState title="Nothing matches" text="Try another word, or show everything again.">
          <Button
            onClick={() => {
              setQuery("");
              setStatus("all");
              setGroup("");
            }}
          >
            Clear filters
          </Button>
        </EmptyState>
      ) : (
        <SortableList ids={shown.map((e) => e.id)} onMove={move}>
          <ul className="space-y-2.5">
            {shown.map((entry) => {
              const name = titleOf(module, entry.draft);
              const picture = (def.image ?? []).map((key) => lines(entry.draft[key])[0]).find(Boolean);
              const working = busy === entry.id;
              return (
                <SortableItem key={entry.id} id={entry.id} label={name} className={`ad-panel transition-[border-color,opacity] hover:border-[#3d4651] ${working ? "opacity-60" : ""}`}>
                  {(handle) => (
                    <div className="flex items-center gap-2.5 p-2.5 sm:gap-4 sm:pr-4">
                      {handle}
                      {def.image && (
                        <button type="button" tabIndex={-1} aria-hidden="true" onClick={() => setOpen({ id: entry.id })} className="relative size-12 shrink-0 overflow-hidden rounded-lg border border-[var(--ad-edge)] sm:h-14 sm:w-[4.5rem]">
                          {!picture && module === "videos" && entry.draft.url ? <VideoThumb url={entry.draft.url} /> : <Thumb src={picture} fit="contain" sizes="96px" />}
                        </button>
                      )}
                      <div className="min-w-0 flex-1">
                        <button type="button" onClick={() => setOpen({ id: entry.id })} className="block max-w-full truncate text-left font-semibold hover:text-accent">
                          {name}
                        </button>
                        <p className="truncate text-[0.8rem] text-muted">{describe(module, entry.draft, context) || "No details yet"}</p>
                        <span className="mt-1.5 block md:hidden">
                          <StatusBadge status={statusOf(entry)} />
                        </span>
                      </div>
                      <span className="hidden md:block">
                        <StatusBadge status={statusOf(entry)} />
                      </span>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <Button size="small" aria-label={`Edit ${name}`} onClick={() => setOpen({ id: entry.id })} className="max-sm:!hidden">
                          <Pencil size={14} /> Edit
                        </Button>
                        <Button kind="danger" size="small" aria-label={`Delete ${name}`} disabled={working} onClick={() => act(entry, "trash")} className="max-sm:!w-9 max-sm:!px-0">
                          <Trash2 size={14} /> <span className="max-sm:hidden">Delete</span>
                        </Button>
                        <Menu.Root>
                          <Menu.Trigger asChild>
                            <Button kind="quiet" size="small-icon" aria-label={`More actions for ${name}`} disabled={working}>
                              <MoreHorizontal size={17} />
                            </Button>
                          </Menu.Trigger>
                          <Menu.Portal>
                            <Menu.Content className="ad-layer ad-menu" align="end" sideOffset={6}>
                              <Item icon={Pencil} onSelect={() => setOpen({ id: entry.id })}>Edit</Item>
                              <Item icon={Copy} onSelect={() => act(entry, "duplicate")}>Duplicate</Item>
                              <Menu.Item asChild className="ad-menu-item">
                                <a href={`/admin/preview?path=${encodeURIComponent(module === "projects" ? `/work/${entry.draft.slug}` : def.preview)}`} target="_blank">
                                  <SquareArrowOutUpRight size={15} /> Preview
                                </a>
                              </Menu.Item>
                              {statusOf(entry) !== "published" && !(entry.hidden && entry.published) && <Item icon={Send} onSelect={() => act(entry, "publish")}>Publish</Item>}
                              {entry.published && <Item icon={Undo2} onSelect={() => act(entry, "unpublish")}>Unpublish</Item>}
                              {entry.hidden ? <Item icon={Eye} onSelect={() => act(entry, "show")}>Show on the website</Item> : <Item icon={EyeOff} onSelect={() => act(entry, "hide")}>Hide from the website</Item>}
                              <Menu.Separator className="my-1 h-px bg-[var(--ad-edge)]" />
                              <Item icon={Trash2} danger onSelect={() => act(entry, "trash")}>Delete</Item>
                            </Menu.Content>
                          </Menu.Portal>
                        </Menu.Root>
                      </div>
                    </div>
                  )}
                </SortableItem>
              );
            })}
          </ul>
        </SortableList>
      )}
      {list.length > 1 && <p className="mt-4 text-[0.8rem] text-muted">Drag a handle to change the order on the website. A new order is live at once.</p>}

      <Drawer
        open={open !== null && (open.id === null || editing !== undefined)}
        onClose={close}
        title={editing ? titleOf(module, editing.draft) : `New ${def.singular}`}
        description={editing ? `Edit ${def.singular}` : "Nothing is public until you publish it."}
      >
        <EntryForm
          key={open?.id ?? "new"}
          module={module}
          entry={editing ?? null}
          context={suggestions}
          onDirty={setDirty}
          onSaved={(kind) => {
            if (kind === "preview") return;
            setDirty(false);
            setOpen(null);
            if (edit || create) router.replace(`/admin/${module}`, { scroll: false });
          }}
        />
      </Drawer>
    </>
  );
}

function Item({ icon: Icon, danger, onSelect, children }: { icon: typeof Eye; danger?: boolean; onSelect: () => void; children: string }) {
  return (
    <Menu.Item className="ad-menu-item" data-danger={danger ? "" : undefined} onSelect={onSelect}>
      <Icon size={15} /> {children}
    </Menu.Item>
  );
}
