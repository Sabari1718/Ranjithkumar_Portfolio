"use client";

import { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";
import { AlertCircle, CheckCircle2, UploadCloud, X } from "lucide-react";
import { toast } from "sonner";
import { fileSize } from "./file-size";
import { ACCEPT, uploadFile, type MediaKind, type Uploaded } from "./upload";

type Task = { id: number; name: string; size: number; share: number; state: "sending" | "done" | "failed"; message?: string };
const hints: Record<MediaKind, string> = { image: "JPG, PNG, WebP, AVIF, GIF or SVG up to 20 MB", video: "MP4 or WebM up to 60 MB", pdf: "PDF up to 20 MB" };
let nextId = 0;

/** A drop area that uploads files one after another and shows how far each one is. */
export function Uploader({ kinds, multiple = true, onUploaded, compact }: { kinds: readonly MediaKind[]; multiple?: boolean; onUploaded: (files: Uploaded[]) => void; compact?: boolean }) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const busy = tasks.some((t) => t.state === "sending");

  const send = useCallback(
    async (files: File[]) => {
      const mine = files.map((file) => ({ file, task: { id: nextId++, name: file.name, size: file.size, share: 0, state: "sending" } as Task }));
      setTasks((all) => [...all.filter((t) => t.state !== "done"), ...mine.map((m) => m.task)]);
      const update = (id: number, change: Partial<Task>) => setTasks((all) => all.map((t) => (t.id === id ? { ...t, ...change } : t)));
      const done: Uploaded[] = [];
      for (const { file, task } of mine) {
        try {
          done.push(await uploadFile(file, (share) => update(task.id, { share })));
          update(task.id, { share: 1, state: "done" });
        } catch (error) {
          update(task.id, { state: "failed", message: (error as Error).message });
        }
      }
      if (done.length) {
        onUploaded(done);
        toast.success(done.length === 1 ? `“${done[0].name}” uploaded` : `${done.length} files uploaded`);
      }
    },
    [onUploaded],
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: Object.fromEntries(kinds.flatMap((kind) => ACCEPT[kind].split(",")).map((type) => [type, []])),
    multiple,
    onDrop: (files, refused) => {
      if (refused.length) toast.error(`${refused[0].file.name}: this kind of file cannot be used here. ${kinds.map((k) => hints[k]).join(". ")}.`);
      if (files.length) void send(files);
    },
  });

  return (
    <div>
      <div
        {...getRootProps({ role: "button", "aria-label": `Upload ${kinds.join(", ")}` })}
        className={`grid cursor-pointer justify-items-center rounded-xl border border-dashed text-center transition-colors ${compact ? "gap-1 px-4 py-4" : "gap-2 px-6 py-8"} ${isDragActive ? "border-accent bg-accent/10" : "border-[#3a424c] bg-[var(--ad-bg)] hover:border-accent/60"}`}
      >
        <input {...getInputProps()} />
        <UploadCloud size={compact ? 20 : 26} className="text-accent" aria-hidden="true" />
        <p className="font-semibold">{isDragActive ? "Drop to upload" : `Drop ${multiple ? "files" : "a file"} here, or choose from your device`}</p>
        <p className="text-[0.78rem] text-muted">{kinds.map((k) => hints[k]).join(" · ")}</p>
      </div>
      {tasks.length > 0 && (
        <ul className="mt-3 space-y-2" aria-live="polite" aria-busy={busy}>
          {tasks.map((task) => (
            <li key={task.id} className="rounded-xl border border-[var(--ad-edge)] bg-[var(--ad-bg)] px-3.5 py-2.5">
              <div className="flex items-center gap-2.5 text-[0.82rem]">
                {task.state === "done" && <CheckCircle2 size={16} className="shrink-0 text-accent" aria-hidden="true" />}
                {task.state === "failed" && <AlertCircle size={16} className="shrink-0 text-[#ff8f8f]" aria-hidden="true" />}
                <span className="min-w-0 flex-1 truncate font-medium">{task.name}</span>
                <span className="shrink-0 text-muted tabular-nums">
                  {task.state === "sending" ? (task.share < 1 ? `${Math.round(task.share * 100)}% of ${fileSize(task.size)}` : "Processing…") : task.state === "done" ? "Uploaded" : "Failed"}
                </span>
                {task.state !== "sending" && (
                  <button type="button" aria-label={`Dismiss ${task.name}`} onClick={() => setTasks((all) => all.filter((t) => t.id !== task.id))} className="shrink-0 rounded p-1 text-muted hover:text-snow">
                    <X size={14} />
                  </button>
                )}
              </div>
              {task.state === "sending" && (
                <span className="mt-2 block h-1 overflow-hidden rounded-full bg-[#2a3038]">
                  <span className={`block h-full origin-left rounded-full bg-accent transition-transform duration-200 ${task.share >= 1 ? "animate-pulse" : ""}`} style={{ transform: `scaleX(${task.share})` }} />
                </span>
              )}
              {task.message && <p className="mt-1 text-[0.8rem] text-[#ff8f8f]">{task.message}</p>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
