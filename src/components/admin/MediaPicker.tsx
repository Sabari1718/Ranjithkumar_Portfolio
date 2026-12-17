"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, Search } from "lucide-react";
import { loadMedia } from "@/app/admin/content-actions";
import { originalImages } from "@/lib/images";
import { Thumb } from "./Thumb";
import { Button, Modal } from "./ui";
import { kindOf, type MediaKind } from "./upload";
import { Uploader } from "./Uploader";

type Item = { url: string; name: string; mime: string; original?: boolean };
const originals: Item[] = originalImages.map((i) => ({ url: i.src, name: i.src.replace("/images/", "").replace(".webp", ""), mime: "image/webp", original: true }));

/** Choose files from the library, or upload new ones without leaving the form. */
export function MediaPicker({ open, onClose, kind, multiple, onPick }: { open: boolean; onClose: () => void; kind: MediaKind; multiple?: boolean; onPick: (urls: string[]) => void }) {
  const [items, setItems] = useState<Item[] | null>(null);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [chosen, setChosen] = useState<string[]>([]);

  const load = useCallback(async () => {
    try {
      const media = await loadMedia();
      if (!media) return setError("Your session has ended. Sign in again in another tab, then reopen this window.");
      setItems([...media.filter((m) => kindOf(m.mime) === kind), ...(kind === "image" ? originals : [])]);
      setError("");
    } catch {
      setError("The library could not be loaded. Check the connection and try again.");
    }
  }, [kind]);

  useEffect(() => {
    if (!open) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- each opening starts fresh and reads the library from the server
    setChosen([]);
    setQuery("");
    void load();
  }, [open, load]);

  const pick = (urls: string[]) => {
    onPick(urls);
    onClose();
  };
  const toggle = (url: string) => (multiple ? setChosen((all) => (all.includes(url) ? all.filter((u) => u !== url) : [...all, url])) : pick([url]));
  const shown = items?.filter((item) => item.name.toLowerCase().includes(query.trim().toLowerCase()));

  return (
    <Modal open={open} onClose={onClose} wide title={multiple ? "Choose files" : "Choose a file"}>
      <div className="space-y-4 px-5 pb-5 sm:px-6">
        <Uploader compact kinds={[kind]} multiple={multiple} onUploaded={(files) => (multiple ? (setChosen((all) => [...all, ...files.map((f) => f.url)]), void load()) : pick([files[0].url]))} />
        <label className="relative block">
          <span className="sr-only">Search files</span>
          <Search size={16} aria-hidden="true" className="absolute top-1/2 left-3.5 -translate-y-1/2 text-muted" />
          <input className="ad-input !pl-10" type="search" placeholder="Search files" value={query} onChange={(e) => setQuery(e.target.value)} />
        </label>
        {error && <p role="alert" className="rounded-xl border border-[#ff6b6b]/35 bg-[#ff6b6b]/10 px-4 py-3 text-[#ff8f8f]">{error}</p>}
        <div className="ad-scroll grid max-h-[46svh] grid-cols-[repeat(auto-fill,minmax(7.5rem,1fr))] gap-3 overflow-y-auto p-0.5" data-lenis-prevent>
          {!shown && !error && Array.from({ length: 12 }, (_, i) => <span key={i} className="ad-skeleton aspect-square" />)}
          {shown?.map((item) => {
            const on = chosen.includes(item.url);
            return (
              <button key={item.url} type="button" aria-pressed={multiple ? on : undefined} onClick={() => toggle(item.url)} className="group text-left">
                <span className={`relative block aspect-square overflow-hidden rounded-xl border-2 transition-colors ${on ? "border-accent" : "border-[var(--ad-edge)] group-hover:border-[#56616d]"}`}>
                  <Thumb src={item.url} mime={item.mime} fit="contain" />
                  {on && (
                    <span className="absolute top-2 right-2 grid size-6 place-items-center rounded-full bg-accent text-night">
                      <Check size={14} strokeWidth={3} />
                    </span>
                  )}
                </span>
                <span className="mt-1.5 block truncate text-[0.78rem] text-muted group-hover:text-snow">{item.name}</span>
              </button>
            );
          })}
          {shown?.length === 0 && <p className="col-span-full py-8 text-center text-muted">{query ? "No file matches your search." : "No files yet. Upload one above."}</p>}
        </div>
        {multiple && (
          <div className="flex items-center justify-between gap-3 border-t border-[var(--ad-edge)] pt-4">
            <p className="text-muted">{chosen.length} selected</p>
            <Button kind="primary" disabled={!chosen.length} onClick={() => pick(chosen)}>
              Use selected
            </Button>
          </div>
        )}
      </div>
    </Modal>
  );
}
