"use client";

import { useState } from "react";
import { Download, FileText, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { deleteResume } from "@/app/admin/content-actions";
import type { Entry } from "@/lib/cms-store";
import { sameValues } from "./status";
import { Badge, Button, EmptyState, useConfirm } from "./ui";
import { fileSize } from "./file-size";
import { When } from "./When";

/** The resume as it is now: the file itself, its name, size and age. */
export function ResumePanel({ entry, size }: { entry: Entry | null; size: number | null }) {
  const ask = useConfirm();
  const [busy, setBusy] = useState(false);
  const { url, name } = entry?.draft ?? {};
  if (!entry || !url)
    return (
      <div className="mb-5">
        <EmptyState title="No resume" text="The Download resume button is hidden on the website. Upload a PDF below and publish it to bring the button back." />
      </div>
    );

  async function remove() {
    if (!(await ask({ title: `Delete “${name}”?`, text: "The Download resume button disappears from the website at once. An uploaded file is deleted for good.", confirm: "Delete", danger: true }))) return;
    setBusy(true);
    const result = await deleteResume().catch(() => ({ ok: false, message: "The server did not answer. Nothing was deleted." }));
    setBusy(false);
    toast[result.ok ? "success" : "error"](result.message);
  }

  const live = entry.published;
  return (
    <section aria-label="Current resume" className="ad-panel mb-5 grid overflow-hidden lg:grid-cols-[1fr_1.15fr]">
      <div className="flex flex-col items-start gap-5 p-5 sm:p-7">
        <span className="grid size-12 place-items-center rounded-xl bg-accent/12 text-accent">
          <FileText size={22} aria-hidden="true" />
        </span>
        <div className="min-w-0 max-w-full">
          <p className="font-display text-lg font-semibold tracking-[-0.02em] [overflow-wrap:anywhere]">{name}</p>
          <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-5 gap-y-1.5 text-[0.86rem]">
            <dt className="text-muted">Size</dt>
            <dd>{size === null ? "Unknown" : fileSize(size)}</dd>
            <dt className="text-muted">Last updated</dt>
            <dd>
              <When iso={entry.updatedAt} />
            </dd>
          </dl>
        </div>
        {!live ? <Badge>Draft</Badge> : sameValues(live, entry.draft) ? <Badge tone="lime">Published</Badge> : <Badge tone="amber">Unpublished changes</Badge>}
        <div className="mt-auto flex flex-wrap gap-2.5">
          <a href={url} download={name} className="ad-btn">
            <Download size={15} /> Download
          </a>
          <Button kind="danger" onClick={remove} busy={busy}>
            {!busy && <Trash2 size={15} />} Delete resume
          </Button>
        </div>
      </div>
      <iframe key={url} src={`${url}#toolbar=0&view=FitH`} title="Preview of the resume" className="h-[26rem] w-full border-t border-[var(--ad-edge)] bg-white lg:border-t-0 lg:border-l" />
    </section>
  );
}
