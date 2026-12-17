import type { Metadata } from "next";
import { MediaLibrary } from "@/components/admin/MediaLibrary";
import { requireAdmin } from "@/lib/admin-session";
import { listMedia } from "@/lib/cms-store";

/** Always read fresh from the database; a skeleton shows meanwhile. */
export const instant = false;

export const metadata: Metadata = { title: "Media library" };

export default async function Page() {
  await requireAdmin();
  return <MediaLibrary items={await listMedia()} />;
}
