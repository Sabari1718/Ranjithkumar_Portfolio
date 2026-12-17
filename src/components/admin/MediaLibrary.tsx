"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Download, ExternalLink, LayoutGrid, List, RefreshCw, Save, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { deleteMedia, renameMedia } from "@/app/admin/content-actions";
import type { MediaItem } from "@/lib/cms-store";
import { originalImages } from "@/lib/images";
import { Thumb } from "./Thumb";
import { Badge, Button, Drawer, EmptyState, PageHead, useConfirm } from "./ui";
import { fileSize } from "./file-size";
import { ACCEPT, kindOf, uploadFile, type MediaKind } from "./upload";
import { Uploader } from "./Uploader";
import { When } from "./When";

type Filter = "all" | MediaKind | "original";
const tabs: { key: Filter; label: string }[] = [
  { key: "all", label: "All uploads" },
  { key: "image", label: "Images" },
  { key: "video", label: "Videos" },
  { key: "pdf", label: "PDFs" },
  { key: "original", label: "Original artwork" },
];
const kindName: Record<MediaKind, string> = { image: "Image", video: "Video", pdf: "PDF" };
const liveUses = (item: MediaItem) => item.uses.filter((u) => !u.inTrash);

/** Every uploaded file, with where it is used. */
export function MediaLibrary({ items }: { items: MediaItem[] }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [view, setView] = useState<"grid" | "list">("grid");
  const [openId, setOpenId] = useState<string | null>(null);
  const needle = query.trim().toLowerCase();
  const shown = items.filter((i) => (filter === "all" || kindOf(i.mime) === filter) && `${i.name} ${i.alt}`.toLowerCase().includes(needle));
  const open = items.find((i) => i.id === openId);
  const count = (key: Filter) => (key === "all" ? items.length : key === "original" ? originalImages.length : items.filter((i) => kindOf(i.mime) === key).length);

  return (
    <>
      <PageHead title="Media library" text="Images, videos and PDFs you can use in any section. Files are stored permanently until you delete them." />
      <Uploader kinds={["image", "video", "pdf"]} onUploaded={() => router.refresh()} />

      <div className="mt-6 mb-4 flex flex-wrap items-center gap-2.5">
        <label className="relative min-w-[13rem] flex-1 sm:max-w-xs">
          <span className="sr-only">Search files</span>
          <Search size={16} aria-hidden="true" className="absolute top-1/2 left-3.5 -translate-y-1/2 text-muted" />
          <input type="search" className="ad-input !pl-10" placeholder="Search files" value={query} onChange={(e) => setQuery(e.target.value)} />
        </label>
        <div role="group" aria-label="File type" className="flex flex-wrap gap-1.5">
          {tabs.map((tab) => (
            <button key={tab.key} type="button" aria-pressed={filter === tab.key} onClick={() => setFilter(tab.key)} className="rounded-lg border border-[var(--ad-edge)] px-3 py-2 text-[0.82rem] font-medium text-muted transition-colors hover:text-snow aria-pressed:border-accent aria-pressed:bg-accent/10 aria-pressed:text-accent">
              {tab.label} <span className="tabular-nums opacity-70">{count(tab.key)}</span>
            </button>
          ))}
        </div>
        <div role="group" aria-label="Layout" className="ml-auto flex gap-1">
          <Button kind={view === "grid" ? undefined : "quiet"} size="icon" aria-label="Grid" aria-pressed={view === "grid"} onClick={() => setView("grid")}>
            <LayoutGrid size={17} />
          </Button>
          <Button kind={view === "list" ? undefined : "quiet"} size="icon" aria-label="List" aria-pressed={view === "list"} onClick={() => setView("list")}>
            <List size={17} />
          </Button>
        </div>
      </div>

      {filter === "original" ? (
        <>
          <p className="mb-4 text-muted">These came with the website and are part of it, so they cannot be deleted here. You can use them in any section.</p>
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(9rem,1fr))] gap-4">
            {originalImages
              .filter((i) => i.src.toLowerCase().includes(needle))
              .map((i) => (
                <li key={i.src}>
                  <a href={i.src} target="_blank" className="group block">
                    <span className="relative block aspect-square overflow-hidden rounded-xl border border-[var(--ad-edge)]">
                      <Thumb src={i.src} fit="contain" />
                    </span>
                    <span className="mt-2 block truncate text-[0.82rem] group-hover:text-accent">{i.src.split("/").pop()}</span>
                  </a>
                </li>
              ))}
          </ul>
        </>
      ) : shown.length === 0 ? (
        <EmptyState title={items.length ? "Nothing matches" : "No uploads yet"} text={items.length ? "Try another word or file type." : "Drop your first files in the area above. They can then be used anywhere on the website."} />
      ) : view === "grid" ? (
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(10rem,1fr))] gap-4">
          {shown.map((item) => (
            <li key={item.id}>
              <button type="button" onClick={() => setOpenId(item.id)} className="group block w-full text-left">
                <span className="relative block aspect-square overflow-hidden rounded-xl border border-[var(--ad-edge)] transition-colors group-hover:border-accent/70">
                  <Thumb src={item.url} mime={item.mime} fit="contain" />
                </span>
                <span className="mt-2 block truncate font-medium group-hover:text-accent">{item.name}</span>
                <span className="block truncate text-[0.78rem] text-muted">
                  {kindName[kindOf(item.mime)]} · {fileSize(item.size)} · {liveUses(item).length ? `used in ${liveUses(item).length}` : "not used"}
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <ul className="ad-panel divide-y divide-[var(--ad-edge)] overflow-hidden">
          {shown.map((item) => (
            <li key={item.id}>
              <button type="button" onClick={() => setOpenId(item.id)} className="flex w-full items-center gap-4 px-4 py-2.5 text-left transition-colors hover:bg-white/4">
                <span className="relative size-11 shrink-0 overflow-hidden rounded-lg">
                  <Thumb src={item.url} mime={item.mime} sizes="48px" />
                </span>
                <span className="min-w-0 flex-1 truncate font-medium">{item.name}</span>
                <span className="hidden w-16 text-[0.82rem] text-muted sm:block">{kindName[kindOf(item.mime)]}</span>
                <span className="w-20 text-right text-[0.82rem] text-muted tabular-nums">{fileSize(item.size)}</span>
                <span className="hidden w-44 text-right text-[0.82rem] text-muted md:block"><When iso={item.createdAt} /></span>
              </button>
            </li>
          ))}
        </ul>
      )}

      <Drawer open={open !== undefined} onClose={() => setOpenId(null)} title={open?.name ?? ""} description={open ? `${kindName[kindOf(open.mime)]} · ${fileSize(open.size)}` : ""}>
        {open && <Details key={open.id} item={open} onGone={(next) => setOpenId(next ?? null)} />}
      </Drawer>
    </>
  );
}

function Details({ item, onGone }: { item: MediaItem; onGone: (next?: string) => void }) {
  const router = useRouter();
  const ask = useConfirm();
  const input = useRef<HTMLInputElement>(null);
  const [name, setName] = useState(item.name);
  const [alt, setAlt] = useState(item.alt);
  const [share, setShare] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const kind = kindOf(item.mime);
  const used = liveUses(item);

  async function save() {
    setBusy(true);
    const result = await renameMedia({ id: item.id, name, alt }).catch(() => ({ ok: false, message: "The server did not answer. Try again." }));
    setBusy(false);
    toast[result.ok ? "success" : "error"](result.message);
  }
  async function replace(file: File) {
    if (used.length && !(await ask({ title: `Replace “${item.name}”?`, text: `The new file appears at once in ${used.length === 1 ? "the place" : `all ${used.length} places`} that use this one.`, confirm: "Replace" }))) return;
    setShare(0);
    try {
      const next = await uploadFile(file, setShare, item.id);
      toast.success("File replaced everywhere it is used");
      router.refresh();
      onGone(next.id);
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setShare(null);
    }
  }
  async function remove() {
    const trashed = item.uses.length - used.length;
    if (!(await ask({ title: `Delete “${item.name}”?`, text: `The file is deleted for good.${trashed ? ` ${trashed === 1 ? "An item" : `${trashed} items`} in the trash still ${trashed === 1 ? "uses" : "use"} it and would lose it.` : ""}`, confirm: "Delete", danger: true }))) return;
    setBusy(true);
    const result = await deleteMedia({ id: item.id }).catch(() => ({ ok: false, message: "The server did not answer. Nothing was deleted." }));
    setBusy(false);
    if (!result.ok) return void toast.error(result.message);
    toast.success(result.message);
    onGone();
  }

  return (
    <div className="ad-scroll min-h-0 flex-1 space-y-7 overflow-y-auto px-5 py-6 sm:px-7">
      <div className="relative overflow-hidden rounded-xl border border-[var(--ad-edge)]">
        {kind === "image" ? (
          <span className="relative block" style={{ aspectRatio: `${item.width ?? 4} / ${item.height ?? 3}`, maxHeight: "46svh" }}>
            <Thumb src={item.url} fit="contain" sizes="640px" />
          </span>
        ) : kind === "video" ? (
          <video src={item.url} controls playsInline preload="metadata" className="max-h-[46svh] w-full bg-black" />
        ) : (
          <iframe src={item.url} title={item.name} className="h-[46svh] w-full bg-white" />
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        <input
          ref={input}
          type="file"
          hidden
          aria-label="Replacement file"
          accept={ACCEPT[kind]}
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file) void replace(file);
          }}
        />
        <Button onClick={() => input.current?.click()} busy={share !== null} disabled={busy}>
          {share === null && <RefreshCw size={15} />} {share === null ? "Replace file" : share < 1 ? `Uploading ${Math.round(share * 100)}%` : "Processing…"}
        </Button>
        <a href={item.url} target="_blank" className="ad-btn">
          <ExternalLink size={15} /> Open
        </a>
        <a href={item.url} download={item.name} className="ad-btn">
          <Download size={15} /> Download
        </a>
        <Button kind="danger" onClick={remove} disabled={busy || used.length > 0} title={used.length ? "This file is in use" : undefined}>
          <Trash2 size={15} /> Delete
        </Button>
      </div>

      <section>
        <h3 className="mb-2 font-display font-semibold">Where it is used</h3>
        {item.uses.length === 0 ? (
          <p className="text-muted">Nowhere yet. It can be deleted safely.</p>
        ) : (
          <>
            <ul className="space-y-1.5">
              {item.uses.map((use, i) => (
                <li key={i} className="flex items-center gap-2">
                  <Link href={use.href} className="link-underline pb-0.5 font-medium hover:text-accent">
                    {use.label}: {use.title}
                  </Link>
                  {use.inTrash && <Badge>In the trash</Badge>}
                </li>
              ))}
            </ul>
            {used.length > 0 && <p className="mt-3 text-[0.82rem] text-muted">To delete this file, replace or remove it in these places first.</p>}
          </>
        )}
      </section>

      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
      >
        <label className="block">
          <span className="mb-1.5 block text-[0.84rem] font-medium">Name</span>
          <input className="ad-input" value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        {kind === "image" && (
          <label className="block">
            <span className="mb-1.5 block text-[0.84rem] font-medium">Description</span>
            <input className="ad-input" value={alt} placeholder="What the image shows" onChange={(e) => setAlt(e.target.value)} />
          </label>
        )}
        <Button type="submit" busy={busy} disabled={!name.trim() || (name === item.name && alt === item.alt)}>
          <Save size={15} /> Save details
        </Button>
      </form>
      <p className="text-[0.8rem] text-muted">
        Uploaded <When iso={item.createdAt} />
        {item.width ? ` · ${item.width} × ${item.height} px` : ""}
      </p>
    </div>
  );
}
