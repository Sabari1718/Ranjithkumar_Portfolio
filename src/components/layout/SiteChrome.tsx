"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/**
 * What surrounds the public pages: smooth scrolling, cursor, header, footer, transitions.
 * The admin has its own, and must not have its scrolling or pointer taken over.
 */
export function SiteChrome({ children }: { children: ReactNode }) {
  return usePathname().startsWith("/admin") ? null : children;
}
