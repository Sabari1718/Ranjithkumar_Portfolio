import type { Entry } from "@/lib/cms-store";
import type { Values } from "@/lib/content-fields";
import { Badge } from "./ui";

const filled = (values: Values | null | undefined) => Object.fromEntries(Object.entries(values ?? {}).filter(([, v]) => v));

/** Whether two versions of a record hold the same content (a missing field equals an empty one). */
export function sameValues(a: Values | null | undefined, b: Values | null | undefined) {
  const x = filled(a);
  const y = filled(b);
  return Object.keys(x).length === Object.keys(y).length && Object.entries(x).every(([key, value]) => y[key] === value);
}

export type Status = "published" | "changed" | "draft" | "hidden";
export const statusOf = (entry: Pick<Entry, "draft" | "published" | "hidden">): Status =>
  entry.hidden ? "hidden" : !entry.published ? "draft" : sameValues(entry.draft, entry.published) ? "published" : "changed";

const looks = {
  published: { tone: "lime", label: "Published" },
  changed: { tone: "amber", label: "Unpublished changes" },
  draft: { tone: "grey", label: "Draft" },
  hidden: { tone: "grey", label: "Hidden" },
} as const;

export function StatusBadge({ status }: { status: Status }) {
  return <Badge tone={looks[status].tone}>{looks[status].label}</Badge>;
}
