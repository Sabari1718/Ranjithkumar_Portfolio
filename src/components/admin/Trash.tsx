"use client";

import { useState } from "react";
import { RotateCcw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { entryAction } from "@/app/admin/content-actions";
import { Button, EmptyState, PageHead, useConfirm } from "./ui";
import { When } from "./When";

type Item = { id: string; title: string; kind: string; href: string; deletedAt: string };

export function Trash({ items }: { items: Item[] }) {
  const ask = useConfirm();
  const [busy, setBusy] = useState<string | null>(null);

  async function act(item: Item, op: "restore" | "purge") {
    if (op === "purge" && !(await ask({ title: `Delete “${item.title}” for good?`, text: "It cannot be restored after this. Its images stay in the media library.", confirm: "Delete for good", danger: true }))) return;
    setBusy(item.id);
    const result = await entryAction({ id: item.id, op }).catch(() => ({ ok: false, message: "The server did not answer. Nothing was changed." }));
    setBusy(null);
    toast[result.ok ? "success" : "error"](result.message);
  }

  return (
    <>
      <PageHead title="Trash" text="Deleted items stay here until you delete them for good. Visitors do not see them." />
      {items.length === 0 ? (
        <EmptyState title="The trash is empty" text="Anything you delete from a list can be restored from here." />
      ) : (
        <ul className="ad-panel divide-y divide-[var(--ad-edge)]">
          {items.map((item) => (
            <li key={item.id} className={`flex flex-wrap items-center gap-3 px-4 py-3.5 sm:px-5 ${busy === item.id ? "opacity-60" : ""}`}>
              <div className="min-w-0 flex-1 basis-48">
                <p className="truncate font-semibold">{item.title}</p>
                <p className="text-[0.8rem] text-muted first-letter:uppercase">
                  {item.kind}, deleted <When iso={item.deletedAt} />
                </p>
              </div>
              <Button size="small" aria-label={`Restore ${item.title}`} disabled={busy !== null} onClick={() => act(item, "restore")}>
                <RotateCcw size={14} /> Restore
              </Button>
              <Button kind="danger" size="small" aria-label={`Delete ${item.title} for good`} disabled={busy !== null} onClick={() => act(item, "purge")}>
                <Trash2 size={14} /> Delete for good
              </Button>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
