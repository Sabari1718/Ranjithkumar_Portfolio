"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ComponentProps, MouseEvent } from "react";
import { scrollToTarget } from "@/lib/scroll";
import { closeWork, isPlainClick, isTransitioning, openWork } from "@/lib/transition";

type Props = Omit<ComponentProps<typeof Link>, "href"> & { href: string };

/**
 * A link that understands the site's routes:
 * - on the home page, "/home#about" glides to the section instead of jumping;
 * - Home → Work and Work → Home run the cinematic route transition;
 * - anything else navigates with a page transition (and lands on the section).
 */
export function NavLink({ href, onClick, ...rest }: Props) {
  const pathname = usePathname();
  const [path, hash] = href.split("#");
  const isContinuation = path === "/home" && hash && hash !== "work" && /^\/work(?:\/|$)/.test(pathname);
  const target = isContinuation ? pathname : path || "/";
  const samePage = target === pathname;

  function handleClick(e: MouseEvent<HTMLAnchorElement>) {
    onClick?.(e);
    if (e.defaultPrevented || !isPlainClick(e)) return;
    if (isTransitioning()) return e.preventDefault();
    const point = { x: e.clientX || window.innerWidth / 2, y: e.clientY || 40 };
    if (target === "/work" && pathname === "/home") {
      if (openWork({ point })) e.preventDefault();
      return;
    }
    if (target === "/home" && pathname === "/work") {
      if (closeWork({ point, hash })) e.preventDefault();
      return;
    }
    if (!samePage) return;
    e.preventDefault();
    if (hash) {
      const section = Array.from(document.querySelectorAll<HTMLElement>(`main #${CSS.escape(hash)}`)).find((element) => element.getClientRects().length > 0);
      if (section) scrollToTarget(section);
      history.replaceState(null, "", `#${hash}`);
    } else {
      scrollToTarget(0);
      history.replaceState(null, "", path || "/");
    }
  }

  return <Link href={isContinuation ? `${target}#${hash}` : href} transitionTypes={["page"]} scroll={!hash} onClick={handleClick} {...rest} />;
}
