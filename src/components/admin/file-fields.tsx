"use client";

import { useState } from "react";
import { Download, ExternalLink, FolderOpen, ImagePlus, RefreshCw, Trash2 } from "lucide-react";
import { VideoPlayer } from "@/components/projects/VideoPlayer";
import { lines } from "@/lib/content-fields";
import { AddRow, newRow, type Row } from "./list-fields";
import { MediaPicker } from "./MediaPicker";
import { SortableItem, SortableList } from "./Sortable";
import { Thumb, VideoThumb } from "./Thumb";
import { Button } from "./ui";

type Props = { value: string; onChange: (value: string) => void; label: string };
const isVideoLink = (text: string) => /^https:\/\/\S+\.\S+$/.test(text);

/** One image or PDF: preview, upload or choose, replace, remove. */
export function FileInput({ value, onChange, label, kind }: Props & { kind: "image" | "pdf" }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="flex flex-wrap items-center gap-4 rounded-xl border border-[var(--ad-edge)] bg-[var(--ad-bg)] p-3">
      <button type="button" onClick={() => setOpen(true)} aria-label={value ? `Replace ${label}` : `Add ${label}`} className="group relative size-24 shrink-0 overflow-hidden rounded-lg border border-[var(--ad-edge)]">
        {value ? (
          <Thumb src={value} mime={kind === "pdf" ? "application/pdf" : undefined} fit="contain" />
        ) : (
          <span className="absolute inset-0 grid place-items-center bg-[var(--ad-raised)] text-muted transition-colors group-hover:text-accent">
            <ImagePlus size={22} />
          </span>
        )}
      </button>
      <div className="flex min-w-0 flex-1 flex-wrap gap-2">
        <Button size="small" onClick={() => setOpen(true)}>
          {value ? <RefreshCw size={14} /> : <FolderOpen size={14} />} {value ? "Replace" : "Upload or choose"}
        </Button>
        {value && (
          <>
            <a href={value} target="_blank" rel="noreferrer" className="ad-btn" data-size="small">
              <ExternalLink size={14} /> Open
            </a>
            {kind === "pdf" && (
              <a href={value} download className="ad-btn" data-size="small">
                <Download size={14} /> Download
              </a>
            )}
            <Button kind="danger" size="small" aria-label={`Remove ${label}`} onClick={() => onChange("")}>
              <Trash2 size={14} /> Remove
            </Button>
          </>
        )}
      </div>
      <MediaPicker open={open} onClose={() => setOpen(false)} kind={kind} onPick={([url]) => onChange(url)} />
    </div>
  );
}

/** An uploaded video or a link to one, with a player to check it. */
export function VideoInput({ value, onChange, label, aria, title }: Props & { aria: { id: string; "aria-invalid"?: boolean; "aria-describedby"?: string }; title?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2 sm:flex-nowrap">
        <input {...aria} type="text" inputMode="url" className="ad-input" placeholder="https://www.youtube.com/watch?v=…" value={value} onChange={(e) => onChange(e.target.value.trim())} />
        <Button onClick={() => setOpen(true)}>
          <FolderOpen size={15} /> {value.startsWith("/") ? "Replace" : "Upload or choose"}
        </Button>
        {value && (
          <Button kind="danger" size="icon" aria-label={`Remove ${label}`} onClick={() => onChange("")}>
            <Trash2 size={15} />
          </Button>
        )}
      </div>
      {(value.startsWith("/") || isVideoLink(value)) && (
        <div className="max-w-md">
          <VideoPlayer key={value} url={value} title={title || label} />
        </div>
      )}
      <MediaPicker open={open} onClose={() => setOpen(false)} kind="video" onPick={([url]) => onChange(url)} />
    </div>
  );
}

/** Several images or videos, each of which can be replaced, removed and moved. */
export function FilesInput({ value, onChange, label, max = 100, kind }: Props & { max?: number; kind: "image" | "video" }) {
  const [files, setFiles] = useState(() => lines(value).map((url) => newRow(url)));
  /** "add", or the id of the row being replaced. */
  const [picking, setPicking] = useState<string | null>(null);
  const [link, setLink] = useState("");
  const room = max - files.length;

  const update = (next: Row[]) => {
    setFiles(next);
    onChange(next.map((f) => f.a).join("\n"));
  };
  const add = (urls: string[]) => update([...files, ...urls.slice(0, room).map((url) => newRow(url))]);
  const addLink = () => {
    if (!isVideoLink(link) || room <= 0) return;
    add([link]);
    setLink("");
  };

  return (
    <div className="space-y-3" role="group" aria-label={label}>
      {files.length > 0 && (
        <SortableList grid ids={files.map((f) => f.id)} onMove={(ids) => update(ids.map((i) => files.find((f) => f.id === i)!))}>
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] gap-3">
            {files.map((file, i) => (
              <SortableItem key={file.id} id={file.id} label={`${kind} ${i + 1}`} className="overflow-hidden rounded-xl border border-[var(--ad-edge)] bg-[var(--ad-raised)]">
                {(handle) => (
                  <>
                    <div className="relative aspect-[4/3]">{kind === "image" ? <Thumb src={file.a} /> : <VideoThumb url={file.a} />}</div>
                    <div className="flex items-center justify-between p-1">
                      {handle}
                      <span className="text-[0.72rem] text-muted tabular-nums">{i + 1}</span>
                      <span className="flex">
                        <Button kind="quiet" size="small-icon" aria-label={`Replace ${kind} ${i + 1}`} onClick={() => setPicking(file.id)}>
                          <RefreshCw size={14} />
                        </Button>
                        <Button kind="quiet" size="small-icon" data-danger="" aria-label={`Remove ${kind} ${i + 1}`} onClick={() => update(files.filter((f) => f.id !== file.id))}>
                          <Trash2 size={14} />
                        </Button>
                      </span>
                    </div>
                  </>
                )}
              </SortableItem>
            ))}
          </ul>
        </SortableList>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <AddRow onClick={() => setPicking("add")} disabled={room <= 0}>
          {kind === "image" ? "Add images" : "Upload or choose videos"}
        </AddRow>
        {kind === "video" && (
          <span className="flex min-w-[16rem] flex-1 gap-2">
            <input
              className="ad-input !min-h-9 !py-1.5"
              aria-label="Video link"
              placeholder="or paste a YouTube or Vimeo link"
              value={link}
              onChange={(e) => setLink(e.target.value.trim())}
              onKeyDown={(e) => {
                if (e.key !== "Enter") return;
                e.preventDefault();
                addLink();
              }}
            />
            <Button size="small" disabled={!isVideoLink(link) || room <= 0} onClick={addLink}>
              Add link
            </Button>
          </span>
        )}
        <span className="text-[0.78rem] text-muted tabular-nums">
          {files.length} of {max}
        </span>
      </div>
      <MediaPicker
        open={picking !== null}
        onClose={() => setPicking(null)}
        kind={kind}
        multiple={picking === "add"}
        onPick={(urls) => (picking === "add" ? add(urls) : update(files.map((f) => (f.id === picking ? { ...f, a: urls[0] } : f))))}
      />
    </div>
  );
}
