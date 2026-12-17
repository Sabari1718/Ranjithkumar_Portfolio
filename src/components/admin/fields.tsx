"use client";

import { X } from "lucide-react";
import { cmsIcons } from "@/lib/cms-icons";
import { PRESENT, type Field } from "@/lib/cms-schema";
import { lines, orderedSections, sectionList, type Values } from "@/lib/content-fields";
import { FileInput, FilesInput, VideoInput } from "./file-fields";
import { PairsInput, RowsInput } from "./list-fields";
import { SortableItem, SortableList } from "./Sortable";
import { Switch } from "./ui";

export type FormContext = {
  projects?: { slug: string; title: string }[];
  /** Values already used, offered as suggestions. */
  suggestions?: Record<string, string[]>;
  /** This month, as a month number (lib/duration). */
  today: number;
};

export type ControlProps = {
  field: Field;
  id: string;
  value: string;
  onChange: (value: string) => void;
  invalid: boolean;
  describedBy?: string;
  values: Values;
  set: (key: string, value: string) => void;
  context: FormContext;
};

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** "My Project!" → "my-project". While typing, a hyphen at the end is allowed. */
export const toSlug = (text: string, typing = false) => {
  const slug = text
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+/, "");
  return typing ? slug : slug.replace(/-+$/, "");
};

/** The right control for a field. */
export function FieldControl(props: ControlProps) {
  const { field, id, value, onChange, invalid, describedBy, values, set, context } = props;
  const aria = { id, "aria-invalid": invalid || undefined, "aria-describedby": describedBy };
  const file = { value, onChange, label: field.label };

  switch (field.type) {
    case "textarea":
      return <textarea {...aria} className="ad-input" placeholder={field.placeholder} value={value} onChange={(e) => onChange(e.target.value)} />;
    case "select":
    case "project": {
      const options = field.type === "project" ? (context.projects ?? []).map((p) => ({ value: p.slug, label: p.title })) : (field.options ?? []);
      return (
        <select {...aria} className="ad-input" value={value} onChange={(e) => onChange(e.target.value)}>
          {!options.some((o) => o.value === value) && <option value={value}>{value ? `${value} (no longer there)` : "Choose…"}</option>}
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      );
    }
    case "boolean":
      return (
        <div className="flex min-h-11 items-center gap-3">
          <Switch checked={value === "true"} onChange={(on) => onChange(String(on))} label={field.label} />
          <span className="text-muted">{value === "true" ? "Yes" : "No"}</span>
        </div>
      );
    case "color":
      return (
        <div className="flex gap-2">
          <input type="color" className="ad-swatch" aria-label={`${field.label}, colour picker`} value={/^#[0-9a-f]{6}$/i.test(value) ? value : "#1c2127"} onChange={(e) => onChange(e.target.value.toUpperCase())} />
          <input {...aria} className="ad-input" placeholder="#1C2127" maxLength={7} value={value} onChange={(e) => onChange(e.target.value)} />
        </div>
      );
    case "month":
      return <MonthInput {...props} />;
    case "year": {
      const now = Math.floor(context.today / 12);
      return (
        <select {...aria} className="ad-input" value={value} onChange={(e) => onChange(e.target.value)}>
          <option value="">{field.required ? "Choose a year…" : "None"}</option>
          {Array.from({ length: 60 }, (_, i) => String(now + 6 - i)).map((year) => (
            <option key={year}>{year}</option>
          ))}
        </select>
      );
    }
    case "slug":
      return (
        <div className="flex items-stretch">
          <span className="grid place-items-center rounded-l-[0.7rem] border border-r-0 border-[var(--ad-edge)] bg-[var(--ad-raised)] px-3 text-[0.85rem] text-muted">/work/</span>
          <input {...aria} className="ad-input !rounded-l-none" value={value} spellCheck={false} autoCapitalize="none" onChange={(e) => onChange(toSlug(e.target.value, true))} onBlur={(e) => onChange(toSlug(e.target.value))} />
        </div>
      );
    case "icon":
      return <IconPicker value={value} onChange={onChange} label={field.label} />;
    case "list":
    case "paragraphs":
      return <RowsInput {...props} />;
    case "links":
    case "pairs":
      return <PairsInput {...props} />;
    case "image":
      return <FileInput {...file} kind="image" />;
    case "pdf":
      return <FileInput {...file} kind="pdf" />;
    case "video":
      return <VideoInput {...file} aria={aria} title={values.title} />;
    case "images":
      return <FilesInput {...file} max={field.max} kind="image" />;
    case "videos":
      return <FilesInput {...file} max={field.max} kind="video" />;
    case "sections":
      return <SectionsInput order={value} onOrder={onChange} hidden={values.hiddenSections ?? ""} onHidden={(v) => set("hiddenSections", v)} />;
    default: {
      const options = context.suggestions?.[field.key] ?? [];
      return (
        <>
          <input
            {...aria}
            type={field.type === "email" ? "email" : field.type === "phone" ? "tel" : "text"}
            inputMode={field.type === "url" ? "url" : undefined}
            className="ad-input"
            placeholder={field.placeholder}
            value={value}
            list={options.length ? `${id}-options` : undefined}
            onChange={(e) => onChange(e.target.value)}
          />
          {options.length > 0 && (
            <datalist id={`${id}-options`}>
              {options.map((option) => (
                <option key={option} value={option} />
              ))}
            </datalist>
          )}
        </>
      );
    }
  }
}

/** A month and a year, kept as "April 2026"; an end can be the present. */
function MonthInput({ field, id, value, onChange, invalid, describedBy, context }: ControlProps) {
  const current = value === PRESENT;
  const [month = "", year = ""] = current ? [] : value.split(" ");
  const now = Math.floor(context.today / 12);
  const change = (m: string, y: string) => onChange(m || y ? `${m} ${y}` : "");
  return (
    <div className="space-y-2.5">
      <div className={`flex gap-2 ${current ? "opacity-45" : ""}`}>
        <select id={id} aria-invalid={invalid || undefined} aria-describedby={describedBy} disabled={current} className="ad-input" aria-label={`${field.label}: month`} value={month} onChange={(e) => change(e.target.value, year)}>
          <option value="">Month</option>
          {MONTHS.map((m) => (
            <option key={m}>{m}</option>
          ))}
        </select>
        <select aria-invalid={invalid || undefined} disabled={current} className="ad-input" aria-label={`${field.label}: year`} value={year} onChange={(e) => change(month, e.target.value)}>
          <option value="">Year</option>
          {Array.from({ length: 50 }, (_, i) => String(now + 1 - i)).map((y) => (
            <option key={y}>{y}</option>
          ))}
        </select>
      </div>
      {field.key === "end" && (
        <div className="flex items-center gap-3">
          <Switch checked={current} onChange={(on) => onChange(on ? PRESENT : "")} label="Currently working here" />
          <span>Currently working here</span>
        </div>
      )}
    </div>
  );
}

function IconPicker({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-1.5 rounded-xl border border-[var(--ad-edge)] bg-[var(--ad-bg)] p-2">
      {[["", null] as const, ...Object.entries(cmsIcons)].map(([key, Icon]) => (
        <button
          key={key || "none"}
          type="button"
          role="radio"
          aria-checked={value === key}
          aria-label={key || "No icon"}
          title={key || "No icon"}
          onClick={() => onChange(key)}
          className="grid size-9 place-items-center rounded-lg border border-transparent text-muted transition-colors hover:bg-white/5 hover:text-snow aria-checked:border-accent aria-checked:bg-accent/12 aria-checked:text-accent"
        >
          {Icon ? <Icon size={17} /> : <X size={15} />}
        </button>
      ))}
    </div>
  );
}

/** Order and visibility of the homepage sections. */
function SectionsInput({ order, onOrder, hidden, onHidden }: { order: string; onOrder: (v: string) => void; hidden: string; onHidden: (v: string) => void }) {
  const keys = orderedSections(order);
  const off = new Set(lines(hidden));
  const toggle = (key: string, show: boolean) => {
    const next = new Set(off);
    if (show) next.delete(key);
    else next.add(key);
    onHidden([...next].join("\n"));
  };
  return (
    <SortableList ids={keys} onMove={(next) => onOrder(next.join("\n"))}>
      <ul className="space-y-2">
        {keys.map((key) => {
          const section = sectionList.find((s) => s.key === key)!;
          return (
            <SortableItem key={key} id={key} label={section.label} className="rounded-xl border border-[var(--ad-edge)] bg-[var(--ad-raised)] py-2 pr-4 pl-2">
              {(handle) => (
                <div className="flex items-center gap-2">
                  {handle}
                  <span className="min-w-0 flex-1 font-medium">{section.label}</span>
                  <span className="flex flex-wrap justify-end gap-x-5 gap-y-2">
                    {section.parts.map((part) => (
                      <span key={part.key} className="flex items-center gap-2">
                        {section.parts.length > 1 && <span className="text-[0.8rem] text-muted">{part.label}</span>}
                        <Switch checked={!off.has(part.key)} onChange={(on) => toggle(part.key, on)} label={`Show ${part.label}`} />
                      </span>
                    ))}
                  </span>
                </div>
              )}
            </SortableItem>
          );
        })}
      </ul>
    </SortableList>
  );
}
