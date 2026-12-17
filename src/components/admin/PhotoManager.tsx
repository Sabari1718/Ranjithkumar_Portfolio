"use client";

import Image from "next/image";
import { useState, type PointerEvent } from "react";
import { Crop, EyeOff, FolderOpen, ImagePlus, Move, RefreshCw, RotateCcw, Save, Send, SquareArrowOutUpRight, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { saveEntry } from "@/app/admin/content-actions";
import type { Entry } from "@/lib/cms-store";
import { ORIGINAL_PORTRAIT, photoSlots, type Values } from "@/lib/content-fields";
import { isExternal } from "@/lib/pictures";
import { MediaPicker } from "./MediaPicker";
import { sameValues } from "./status";
import { Badge, Button, Drawer, PageHead, Switch, useConfirm } from "./ui";
import { leaveQuestion, useUnsaved } from "./unsaved";

type Slot = (typeof photoSlots)[number];
const round = (n: number) => String(Math.round(n * 10) / 10);

/** A photo slot's values with every blank filled in. */
const complete = (slot: Slot, v: Values | null | undefined): Values => ({
  url: v?.url ?? "",
  x: v?.x || String(slot.x),
  y: v?.y || String(slot.y),
  zoom: v?.zoom || "1",
  fit: v?.fit || slot.fit,
  hidden: v?.hidden === "true" ? "true" : "false",
  alt: v?.alt ?? "",
});
const shownUrl = (slot: Slot, v: Values) => (v.hidden === "true" ? "" : v.url || (slot.original ? ORIGINAL_PORTRAIT : ""));

/** The photo exactly as its place on the site frames it. */
function Framed({ slot, values, className = "" }: { slot: Slot; values: Values; className?: string }) {
  const url = shownUrl(slot, values);
  return (
    <span className={`relative block overflow-hidden bg-surface ${slot.ratio === 1 ? "rounded-full" : "rounded-2xl"} ${className}`} style={{ aspectRatio: slot.ratio }}>
      {url ? (
        <Image
          src={url}
          unoptimized={isExternal(url)}
          alt=""
          fill
          sizes="360px"
          draggable={false}
          className={slot.key === "contact" || slot.key === "footer" ? "" : "grayscale"}
          style={{ objectFit: values.fit as "cover" | "contain", objectPosition: `${values.x}% ${values.y}%`, scale: values.zoom, transformOrigin: `${values.x}% ${values.y}%` }}
        />
      ) : (
        <span className="absolute inset-0 grid place-content-center justify-items-center gap-1.5 text-muted">
          {values.hidden === "true" ? <EyeOff size={20} /> : <ImagePlus size={20} />}
          <span className="text-[0.72rem]">{values.hidden === "true" ? "Hidden" : "Empty"}</span>
        </span>
      )}
    </span>
  );
}

/** Six photo places, each with its own photo, framing, draft and published version. */
export function PhotoManager({ entries }: { entries: Entry[] }) {
  const [open, setOpen] = useState<Slot | null>(null);
  const [dirty, setDirty] = useState(false);
  const ask = useConfirm();
  const close = async () => {
    if (dirty && !(await ask(leaveQuestion))) return;
    setDirty(false);
    setOpen(null);
  };
  const entryOf = (slot: Slot) => entries.find((e) => e.key === slot.key);
  return (
    <>
      <PageHead title="Photo manager" text="Each place on the website has its own photo. Changing one never changes another." />
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {photoSlots.map((slot) => {
          const entry = entryOf(slot);
          const draft = complete(slot, entry?.draft);
          const live = complete(slot, entry?.published);
          return (
            <li key={slot.key} className="ad-panel flex gap-5 p-5">
              <button type="button" onClick={() => setOpen(slot)} aria-label={`Edit ${slot.label}`} className="w-28 shrink-0 self-center transition-transform duration-500 ease-[var(--ease-settle)] hover:scale-[1.03]">
                <Framed slot={slot} values={draft} />
              </button>
              <div className="flex min-w-0 flex-1 flex-col items-start">
                <h2 className="font-display text-[1.02rem] leading-snug font-semibold tracking-[-0.02em]">{slot.label}</h2>
                <p className="mt-1 text-[0.8rem] text-muted">{slot.where}</p>
                <span className="my-3">
                  {!sameValues(draft, live) ? <Badge tone="amber">Unpublished changes</Badge> : live.hidden === "true" ? <Badge>Hidden</Badge> : live.url ? <Badge tone="lime">Your photo</Badge> : slot.original ? <Badge tone="lime">Original photo</Badge> : <Badge>Empty</Badge>}
                </span>
                <Button size="small" className="mt-auto" aria-label={`Change ${slot.label}`} onClick={() => setOpen(slot)}>
                  <Crop size={14} /> Change photo
                </Button>
              </div>
            </li>
          );
        })}
      </ul>
      <Drawer open={open !== null} onClose={close} title={open?.label ?? ""} description={open?.where}>
        {open && <PhotoEditor key={open.key} slot={open} entry={entryOf(open)} onDirty={setDirty} />}
      </Drawer>
    </>
  );
}

function PhotoEditor({ slot, entry, onDirty }: { slot: Slot; entry?: Entry; onDirty: (dirty: boolean) => void }) {
  const ask = useConfirm();
  const [values, setValues] = useState(() => complete(slot, entry?.draft));
  const [saved, setSaved] = useState(values);
  const [revision, setRevision] = useState(entry?.updatedAt);
  const [picking, setPicking] = useState(false);
  const [busy, setBusy] = useState<"draft" | "publish" | "preview" | null>(null);
  const [drag, setDrag] = useState<{ x: number; y: number; px: number; py: number } | null>(null);
  const dirty = !sameValues(values, saved);
  const behind = !sameValues(saved, complete(slot, entry?.published));
  useUnsaved(dirty);

  const set = (change: Values) => {
    const next = { ...values, ...change };
    setValues(next);
    onDirty(!sameValues(next, saved));
  };
  const start = { x: String(slot.x), y: String(slot.y), zoom: "1", fit: slot.fit };
  const url = shownUrl(slot, values);

  async function remove() {
    if (!slot.original) return set({ ...start, url: "", hidden: "false" });
    const answer = await ask({
      title: `Remove the ${slot.label.toLowerCase()}?`,
      text: "Show the original photo of the website here, or leave this place without a photo. Nothing changes for visitors until you publish.",
      confirm: "Use the original photo",
      other: "Hide the photo",
    });
    if (answer === "confirm") set({ ...start, url: "", hidden: "false" });
    if (answer === "other") set({ ...start, url: "", hidden: "true" });
  }

  async function save(kind: "draft" | "publish" | "preview") {
    const tab = kind === "preview" ? window.open("about:blank", "rk-preview") : null;
    setBusy(kind);
    const result = await saveEntry({ module: "photo", key: slot.key, values, publish: kind === "publish", revision }).catch(() => ({ ok: false, message: "The server did not answer. Try again.", revision: undefined }));
    setBusy(null);
    if (!result.ok) {
      tab?.close();
      return void toast.error(result.message);
    }
    setRevision(result.revision);
    setSaved(values);
    onDirty(false);
    if (tab) tab.location.href = `/admin/preview?path=${encodeURIComponent(slot.preview)}`;
    toast.success(kind === "preview" ? "Draft saved. The preview opens in another tab" : result.message);
  }

  // Dragging moves the photo under the pointer, whatever the zoom.
  const down = (e: PointerEvent) => {
    if (!url) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setDrag({ x: e.clientX, y: e.clientY, px: Number(values.x), py: Number(values.y) });
  };
  const move = (e: PointerEvent) => {
    if (!drag) return;
    const box = e.currentTarget.getBoundingClientRect();
    const share = 100 / Math.max(0.5, Number(values.zoom));
    const clamp = (n: number) => Math.min(100, Math.max(0, n));
    set({ x: round(clamp(drag.px - ((e.clientX - drag.x) / box.width) * share)), y: round(clamp(drag.py - ((e.clientY - drag.y) / box.height) * share)) });
  };

  return (
    <>
      <div className="ad-scroll min-h-0 flex-1 space-y-7 overflow-y-auto px-5 py-6 sm:px-7">
        <div className="flex flex-wrap items-center gap-6">
          <div data-grab="" onPointerDown={down} onPointerMove={move} onPointerUp={() => setDrag(null)} onPointerCancel={() => setDrag(null)} className={`w-full max-w-[17rem] touch-none select-none ${url ? "cursor-grab active:cursor-grabbing" : ""}`}>
            <Framed slot={slot} values={values} className="border border-[var(--ad-edge)]" />
          </div>
          <div className="flex min-w-[12rem] flex-1 flex-col items-stretch gap-2.5">
            <Button onClick={() => setPicking(true)}>
              {values.url ? <RefreshCw size={15} /> : <FolderOpen size={15} />} {values.url ? "Replace photo" : "Upload or choose"}
            </Button>
            {(url || values.hidden === "true") && (slot.original || values.url) && values.hidden !== "true" && (
              <Button kind="danger" onClick={remove}>
                <Trash2 size={15} /> Remove photo
              </Button>
            )}
            {slot.original && (values.url || values.hidden === "true") && (
              <Button onClick={() => set({ ...start, url: "", hidden: "false" })}>
                <RotateCcw size={15} /> Use the original photo
              </Button>
            )}
          </div>
        </div>

        {url && (
          <section aria-label="Crop and position" className="space-y-5">
            <p className="flex items-center gap-2 text-muted">
              <Move size={15} aria-hidden="true" /> Drag the photo to move it inside its frame.
            </p>
            <div className="grid gap-5 sm:grid-cols-2">
              {(
                [
                  ["zoom", "Zoom", 1, 3, 0.05, `${Math.round(Number(values.zoom) * 100)}%`],
                  ["x", "Left to right", 0, 100, 1, `${Math.round(Number(values.x))}%`],
                  ["y", "Top to bottom", 0, 100, 1, `${Math.round(Number(values.y))}%`],
                ] as const
              ).map(([key, label, min, max, step, text]) => (
                <label key={key} className="block">
                  <span className="mb-1 flex justify-between text-[0.84rem] font-medium">
                    {label} <span className="text-muted tabular-nums">{text}</span>
                  </span>
                  <input type="range" className="ad-range" min={min} max={max} step={step} value={values[key]} onChange={(e) => set({ [key]: e.target.value })} />
                </label>
              ))}
              <label className="block">
                <span className="mb-1.5 block text-[0.84rem] font-medium">Fit</span>
                <select className="ad-input" value={values.fit} onChange={(e) => set({ fit: e.target.value })}>
                  <option value="cover">Fill the frame</option>
                  <option value="contain">Show the whole photo</option>
                </select>
              </label>
            </div>
            <Button size="small" onClick={() => set(start)}>
              <RotateCcw size={14} /> Reset position
            </Button>
          </section>
        )}

        <label className="block">
          <span className="mb-1.5 block text-[0.84rem] font-medium">Description for screen readers</span>
          <input className="ad-input" value={values.alt} placeholder="Portrait of …" onChange={(e) => set({ alt: e.target.value })} />
        </label>
        <div className="flex items-center gap-3">
          <Switch checked={values.hidden !== "true"} onChange={(on) => set({ hidden: String(!on) })} label="Show this photo on the website" />
          <span>Show this photo on the website</span>
        </div>
      </div>
      <footer className="flex shrink-0 flex-wrap items-center gap-2.5 border-t border-[var(--ad-edge)] px-5 py-4 sm:px-7">
        <p className="mr-auto text-[0.82rem] text-muted" aria-live="polite">
          {dirty ? <span className="text-[#f5c451]">Unsaved changes</span> : behind ? "Draft saved, not published yet" : "Everything is published"}
        </p>
        <Button kind="quiet" onClick={() => save("preview")} busy={busy === "preview"} disabled={busy !== null}>
          <SquareArrowOutUpRight size={15} /> Preview
        </Button>
        <Button onClick={() => save("draft")} busy={busy === "draft"} disabled={busy !== null || !dirty}>
          <Save size={16} /> Save draft
        </Button>
        <Button kind="primary" onClick={() => save("publish")} busy={busy === "publish"} disabled={busy !== null || (!dirty && !behind)}>
          <Send size={16} /> Publish
        </Button>
      </footer>
      <MediaPicker open={picking} onClose={() => setPicking(false)} kind="image" onPick={([picked]) => set({ ...start, url: picked, hidden: "false" })} />
    </>
  );
}
