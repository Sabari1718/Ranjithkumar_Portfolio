"use client";

import { usePathname } from "next/navigation";

/** Shown to the administrator while the site is displaying drafts. Plain links: leaving must be a real page load. */
export function PreviewBar() {
  const pathname = usePathname();
  if (pathname.startsWith("/admin")) return null;
  return (
    <div role="status" className="fixed bottom-4 left-1/2 z-[125] flex w-max max-w-[calc(100vw-2rem)] -translate-x-1/2 items-center gap-3 rounded-full border border-accent/50 bg-surface py-2 pr-2 pl-5 text-sm text-snow shadow-[0_20px_50px_-20px_#000]">
      <span className="truncate">
        <b className="font-semibold text-accent">Preview.</b> Drafts are showing; visitors do not see them.
      </span>
      <a href={`/admin/preview?exit=1&path=${encodeURIComponent(pathname)}`} className="shrink-0 rounded-full bg-accent px-4 py-2 font-semibold text-night hover:bg-accent-hover">
        Exit
      </a>
    </div>
  );
}
