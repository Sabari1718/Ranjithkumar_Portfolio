import type { Metadata } from "next";
import { PhotoManager } from "@/components/admin/PhotoManager";
import { requireAdmin } from "@/lib/admin-session";
import { listEntries } from "@/lib/cms-store";

/** Always read fresh from the database; a skeleton shows meanwhile. */
export const instant = false;

export const metadata: Metadata = { title: "Photo manager" };

export default async function Page() {
  await requireAdmin();
  return <PhotoManager entries={await listEntries("photo")} />;
}
