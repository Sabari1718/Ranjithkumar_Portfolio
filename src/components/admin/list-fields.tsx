"use client";

import { useState, type ClipboardEvent, type ReactNode } from "react";
import { Plus, Trash2 } from "lucide-react";
import { lines } from "@/lib/content-fields";
import type { ControlProps } from "./fields";
import { SortableItem, SortableList } from "./Sortable";
import { Button } from "./ui";

/** A row of a list being edited. Empty rows stay on screen but are not saved. */
export type Row = { id: string; a: string; b: string };
let count = 0;
export const newRow = (a = "", b = ""): Row => ({ id: `row-${count++}`, a, b });

export function AddRow({ onClick, children, disabled }: { onClick: () => void; children: ReactNode; disabled?: boolean }) {
  return (
    <Button size="small" onClick={onClick} disabled={disabled}>
      <Plus size={15} /> {children}
    </Button>
  );
}

function RemoveRow({ onRemove, what }: { onRemove: () => void; what: string }) {
  return (
    <Button kind="quiet" size="small-icon" data-danger="" aria-label={`Remove ${what}`} onClick={onRemove}>
      <Trash2 size={15} />
    </Button>
  );
}

/** One line, or one paragraph, per row. Pasting several lines makes several rows. */
export function RowsInput({ field, id, value, onChange, invalid, describedBy }: ControlProps) {
  const [rows, setRows] = useState(() => lines(value).map((line) => newRow(line)));
  const long = field.type === "paragraphs";
  const full = Boolean(field.max && rows.length >= field.max);

  const update = (next: Row[]) => {
    setRows(next);
    onChange(
      next
        .map((r) => r.a.replace(/\s*\n\s*/g, " ").trim())
        .filter(Boolean)
        .join("\n"),
    );
  };
  const paste = (i: number) => (e: ClipboardEvent<HTMLTextAreaElement>) => {
    const parts = lines(e.clipboardData.getData("text")).map((line) => line.replace(/^[•\-–*]\s+/, ""));
    if (parts.length < 2) return;
    e.preventDefault();
    const keep = rows[i].a.trim() ? [rows[i]] : [];
    update([...rows.slice(0, i), ...keep, ...parts.map((part) => newRow(part)), ...rows.slice(i + 1)]);
  };

  return (
    <div className="space-y-2.5">
      {rows.length > 0 && (
        <SortableList ids={rows.map((r) => r.id)} onMove={(ids) => update(ids.map((i) => rows.find((r) => r.id === i)!))}>
          <ul className="space-y-2">
            {rows.map((r, i) => (
              <SortableItem key={r.id} id={r.id} label={`${field.label} ${i + 1}`} className="flex items-start gap-1.5 rounded-xl bg-[var(--ad-panel)]">
                {(handle) => (
                  <>
                    <span className="mt-1.5">{handle}</span>
                    <textarea
                      id={i === 0 ? id : undefined}
                      aria-label={`${field.label}, ${i + 1}`}
                      aria-invalid={invalid || undefined}
                      aria-describedby={describedBy}
                      data-small={long ? undefined : ""}
                      rows={1}
                      className="ad-input"
                      value={r.a}
                      onPaste={paste(i)}
                      onChange={(e) => update(rows.map((x) => (x.id === r.id ? { ...x, a: e.target.value } : x)))}
                      onKeyDown={(e) => {
                        if (e.key !== "Enter" || long) return;
                        e.preventDefault();
                        if (full) return;
                        setRows([...rows.slice(0, i + 1), newRow(), ...rows.slice(i + 1)]);
                        const list = e.currentTarget.closest("ul");
                        requestAnimationFrame(() => list?.querySelectorAll("textarea")[i + 1]?.focus());
                      }}
                    />
                    <span className="mt-1">
                      <RemoveRow what={`${field.label.toLowerCase()} ${i + 1}`} onRemove={() => update(rows.filter((x) => x.id !== r.id))} />
                    </span>
                  </>
                )}
              </SortableItem>
            ))}
          </ul>
        </SortableList>
      )}
      <AddRow disabled={full} onClick={() => setRows([...rows, newRow()])}>
        {long ? "Add paragraph" : "Add item"}
      </AddRow>
    </div>
  );
}

/** "Label | value" rows: links, and free label-and-text pairs. */
export function PairsInput({ field, value, onChange, invalid, describedBy }: ControlProps) {
  const [first, second] = field.type === "links" ? ["Name", "Address"] : ["Label", "Text"];
  const [a = "", b = ""] = (field.placeholder ?? "").split("|").map((s) => s.trim());
  const [rows, setRows] = useState(() =>
    lines(value).map((line) => {
      const at = line.indexOf("|");
      return at < 0 ? newRow(line) : newRow(line.slice(0, at).trim(), line.slice(at + 1).trim());
    }),
  );
  const update = (next: Row[]) => {
    setRows(next);
    onChange(
      next
        .filter((r) => r.a.trim() || r.b.trim())
        .map((r) => `${r.a.replaceAll("|", "/").trim()} | ${r.b.trim()}`)
        .join("\n"),
    );
  };
  const edit = (r: Row, change: Partial<Row>) => update(rows.map((x) => (x.id === r.id ? { ...x, ...change } : x)));

  return (
    <div className="space-y-2.5">
      {rows.length > 0 && (
        <SortableList ids={rows.map((r) => r.id)} onMove={(ids) => update(ids.map((i) => rows.find((r) => r.id === i)!))}>
          <ul className="space-y-2">
            {rows.map((r, i) => (
              <SortableItem key={r.id} id={r.id} label={r.a || `row ${i + 1}`} className="flex items-center gap-1.5 rounded-xl bg-[var(--ad-panel)]">
                {(handle) => (
                  <>
                    {handle}
                    <div className="grid min-w-0 flex-1 gap-2 sm:grid-cols-[2fr_3fr]">
                      <input className="ad-input" aria-label={`${first} ${i + 1}`} placeholder={a || first} value={r.a} onChange={(e) => edit(r, { a: e.target.value })} aria-invalid={(invalid && !r.a.trim()) || undefined} aria-describedby={describedBy} />
                      <input className="ad-input" aria-label={`${second} ${i + 1}`} placeholder={b || second} value={r.b} onChange={(e) => edit(r, { b: e.target.value })} aria-invalid={invalid || undefined} aria-describedby={describedBy} />
                    </div>
                    <RemoveRow what={r.a || `row ${i + 1}`} onRemove={() => update(rows.filter((x) => x.id !== r.id))} />
                  </>
                )}
              </SortableItem>
            ))}
          </ul>
        </SortableList>
      )}
      <AddRow disabled={Boolean(field.max && rows.length >= field.max)} onClick={() => setRows([...rows, newRow()])}>
        {field.type === "links" ? "Add link" : "Add row"}
      </AddRow>
    </div>
  );
}
