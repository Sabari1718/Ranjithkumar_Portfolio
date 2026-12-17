"use client";

import { useEffect, useRef, useState } from "react";
import { Eye, RotateCcw, Save, Send } from "lucide-react";
import { toast } from "sonner";
import { entryAction, saveEntry } from "@/app/admin/content-actions";
import { modules, type Field } from "@/lib/cms-schema";
import type { Entry } from "@/lib/cms-store";
import type { Module, Values } from "@/lib/content-fields";
import { FieldControl, toSlug, type FormContext } from "./fields";
import { sameValues } from "./status";
import { Button, useConfirm } from "./ui";
import { useUnsaved } from "./unsaved";

/** What a new record of a module starts with. */
const starting: Partial<Record<Module, Values>> = {
  projects: { template: "standard", coverFit: "cover", coverTone: "#1C2127", featured: "true" },
  education: { scoreType: "cgpa" },
  videos: { featured: "false" },
};

type Props = {
  module: Module;
  entry: Entry | null;
  context: FormContext;
  onDirty?: (dirty: boolean) => void;
  onSaved?: (kind: "draft" | "publish" | "preview") => void;
  /** Laid out as a page (with its buttons kept in view) instead of inside a drawer. */
  page?: boolean;
};

/** The form of one record: its fields, checks, drafts, preview and publishing. */
export function EntryForm({ module, entry, context, onDirty, onSaved, page }: Props) {
  const def = modules[module];
  const ask = useConfirm();
  const form = useRef<HTMLFormElement>(null);
  const [values, setValues] = useState<Values>(() => entry?.draft ?? starting[module] ?? {});
  const [saved, setSaved] = useState(values);
  const [errors, setErrors] = useState<Values>({});
  const [busy, setBusy] = useState<"draft" | "publish" | "preview" | "discard" | null>(null);
  /** Counts resets, so lists start again from the new values. */
  const [round, setRound] = useState(0);
  /** The address follows the title until it is edited or the project is saved. */
  const [ownSlug, setOwnSlug] = useState(Boolean(values.slug));
  // Saves are checked against the version this form has seen.
  const record = useRef({ id: entry?.id, revision: entry?.updatedAt });

  const dirty = !sameValues(values, saved);
  const behind = Boolean(entry?.published) && !sameValues(entry!.published, saved);
  useUnsaved(dirty);
  useEffect(() => onDirty?.(dirty), [dirty, onDirty]);
  useEffect(() => {
    if (entry) record.current = { id: entry.id, revision: entry.updatedAt };
  }, [entry]);

  const set = (key: string, value: string) => {
    if (key === "slug") setOwnSlug(value !== "");
    setValues((all) => ({ ...all, [key]: value, ...(key === "title" && module === "projects" && !ownSlug ? { slug: toSlug(value) } : {}) }));
    setErrors((all) => (all[key] ? Object.fromEntries(Object.entries(all).filter(([k]) => k !== key)) : all));
  };

  async function save(kind: "draft" | "publish" | "preview") {
    // Opened before waiting, or the browser would block it.
    const tab = kind === "preview" ? window.open("about:blank", "rk-preview") : null;
    setBusy(kind);
    try {
      const result = await saveEntry({ module, id: record.current.id, revision: record.current.revision, values, publish: kind === "publish" });
      if (!result.ok) {
        tab?.close();
        setErrors(result.errors ?? {});
        toast.error(result.message);
        const first = def.fields.find((f) => result.errors?.[f.key]);
        if (first) form.current?.querySelector(`[data-field="${CSS.escape(first.key)}"]`)?.scrollIntoView({ block: "center", behavior: "smooth" });
        return;
      }
      record.current = { id: result.id, revision: result.revision };
      setSaved(values);
      setErrors({});
      setOwnSlug(true);
      if (kind === "preview") {
        const path = module === "projects" && values.slug ? `/work/${values.slug}` : def.preview;
        const url = `/admin/preview?path=${encodeURIComponent(path)}`;
        if (tab) tab.location.href = url;
        else window.open(url, "_blank");
        toast.success("Draft saved. The preview opens in another tab");
      } else toast.success(result.message);
      onSaved?.(kind);
    } catch {
      tab?.close();
      toast.error("The server did not answer. Your changes are still here: check the connection and try again.");
    } finally {
      setBusy(null);
    }
  }

  async function discard() {
    if (!entry?.published) return;
    if (!(await ask({ title: "Go back to the published version?", text: "The draft is replaced by what visitors see now. This cannot be undone.", confirm: "Discard draft", danger: true }))) return;
    setBusy("discard");
    const result = await entryAction({ id: entry.id, op: "discard" }).catch(() => ({ ok: false, message: "The server did not answer. Try again." }));
    setBusy(null);
    if (!result.ok) return void toast.error(result.message);
    setValues(entry.published);
    setSaved(entry.published);
    setErrors({});
    setRound((n) => n + 1);
    toast.success(result.message);
  }

  const groups: { name: string; fields: Field[] }[] = [];
  for (const field of def.fields) {
    const name = field.group ?? "";
    const last = groups.at(-1);
    if (last?.name === name) last.fields.push(field);
    else groups.push({ name, fields: [field] });
  }

  return (
    <form
      ref={form}
      noValidate
      className="flex min-h-0 flex-1 flex-col"
      onSubmit={(e) => {
        e.preventDefault();
        void save("draft");
      }}
    >
      <div key={round} className={page ? "space-y-5 pb-6" : "ad-scroll min-h-0 flex-1 space-y-9 overflow-y-auto px-5 py-6 sm:px-7"}>
        {groups.map((group, g) => (
          <section key={g} aria-label={group.name || def.label} className={page ? "ad-panel p-5 sm:p-7" : ""}>
            {group.name && <h2 className="mb-5 font-display text-[1.02rem] font-semibold tracking-[-0.02em]">{group.name}</h2>}
            <div className="grid gap-5 sm:grid-cols-2">
              {group.fields.map((field) => {
                const id = `${module}-${field.key}`.replaceAll(".", "-");
                const error = errors[field.key];
                const note = error || field.help;
                return (
                  <div key={field.key} data-field={field.key} className={`min-w-0 ${field.half ? "" : "sm:col-span-2"}`}>
                    <label htmlFor={id} className="mb-1.5 block text-[0.84rem] font-medium text-snow/90">
                      {field.label}
                      {field.required && (
                        <span className="ml-1 text-accent" title="Needed to publish">
                          *
                        </span>
                      )}
                    </label>
                    <FieldControl
                      field={field}
                      id={id}
                      value={values[field.key] ?? ""}
                      onChange={(v) => set(field.key, v)}
                      invalid={Boolean(error)}
                      describedBy={note ? `${id}-note` : undefined}
                      values={values}
                      set={set}
                      context={context}
                    />
                    {note && (
                      <p id={`${id}-note`} role={error ? "alert" : undefined} className={`mt-1.5 text-[0.78rem] leading-relaxed ${error ? "font-medium text-[#ff8f8f]" : "text-muted"}`}>
                        {note}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        ))}
      </div>

      <footer className={`z-20 flex flex-wrap items-center gap-2.5 border-[var(--ad-edge)] bg-[var(--ad-panel)] ${page ? "sticky bottom-4 rounded-2xl border px-4 py-3 shadow-[0_24px_60px_-20px_#000]" : "shrink-0 border-t px-5 py-4 sm:px-7"}`}>
        <p className="mr-auto text-[0.82rem] text-muted" aria-live="polite">
          {dirty ? <span className="text-[#f5c451]">Unsaved changes</span> : behind ? "Draft saved, not published yet" : entry?.published ? "Everything is published" : entry ? "Draft, not published yet" : "Not saved yet"}
        </p>
        {behind && !dirty && (
          <Button kind="quiet" onClick={discard} busy={busy === "discard"} disabled={busy !== null}>
            <RotateCcw size={15} /> Discard draft
          </Button>
        )}
        <Button kind="quiet" onClick={() => save("preview")} busy={busy === "preview"} disabled={busy !== null}>
          <Eye size={16} /> Preview
        </Button>
        <Button type="submit" busy={busy === "draft"} disabled={busy !== null || (!dirty && Boolean(entry))}>
          <Save size={16} /> Save draft
        </Button>
        <Button kind="primary" onClick={() => save("publish")} busy={busy === "publish"} disabled={busy !== null || (!dirty && Boolean(entry?.published) && !behind)}>
          <Send size={16} /> Publish
        </Button>
      </footer>
    </form>
  );
}
