"use client";

import { useEffect, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { useContent } from "@/components/ContentProvider";
import { navigation } from "@/lib/sections";
import { linksFor, isProfile } from "@/data/contact";
import { ui, useStore } from "@/lib/store";
import { lockScroll } from "@/lib/scroll";
import { NavLink } from "./NavLink";

const ease = [0.77, 0, 0.18, 1] as const;
const noop = () => () => {};

/** The menu button inside the pill (small screens). */
export function MenuToggle() {
  const open = useStore(ui, (s) => s.menuOpen, false);
  return (
    <button
      id="menu-toggle"
      type="button"
      className="relative ml-1 flex size-[34px] shrink-0 items-center justify-center rounded-full bg-white/8 md:hidden"
      aria-expanded={open}
      aria-controls="mobile-menu"
      onClick={() => ui.set((s) => ({ menuOpen: !s.menuOpen }))}
    >
      <span className="sr-only">{open ? "Close menu" : "Open menu"}</span>
      <span aria-hidden="true" className="relative block h-2.5 w-4">
        <motion.i
          className="absolute inset-x-0 top-0 block h-[1.5px] bg-current"
          animate={open ? { rotate: 45, y: 4.25 } : { rotate: 0, y: 0 }}
          transition={{ duration: 0.5, ease }}
        />
        <motion.i
          className="absolute inset-x-0 bottom-0 block h-[1.5px] bg-current"
          animate={open ? { rotate: -45, y: -4.25 } : { rotate: 0, y: 0 }}
          transition={{ duration: 0.5, ease }}
        />
      </span>
    </button>
  );
}

/**
 * Full-screen menu for small screens: a curtain drops behind the pill, links rise in one
 * by one. Rendered into <body> (the pill's backdrop blur would otherwise trap it).
 */
export function MenuPanel({ active }: { active: string }) {
  const cms = useContent();
  const contactLinks = linksFor(cms.contact?.[0]);
  const open = useStore(ui, (s) => s.menuOpen, false);
  const pathname = usePathname();
  const mounted = useSyncExternalStore(noop, () => true, () => false);

  // Close on navigation.
  useEffect(() => {
    ui.set({ menuOpen: false });
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    lockScroll(true);
    const trigger = document.getElementById("menu-toggle");
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") ui.set({ menuOpen: false });
      const panel = document.getElementById("mobile-menu");
      if (e.key !== "Tab" || !panel) return;
      // Keep focus inside the menu (the toggle button stays reachable).
      const items = [trigger, ...panel.querySelectorAll<HTMLElement>("a,button")].filter((el): el is HTMLElement => !!el);
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      lockScroll(false);
      trigger?.focus({ preventScroll: true });
    };
  }, [open]);

  if (!mounted) return null;
  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          id="mobile-menu"
          role="dialog"
          aria-modal="true"
          aria-label="Menu"
          data-lenis-prevent
          className="fixed inset-0 z-[79] flex flex-col justify-between overflow-y-auto overscroll-contain bg-surface px-gutter pt-[calc(var(--nav-h)+1.25rem)] pb-8 text-snow md:hidden"
          initial={{ clipPath: "circle(0% at 50% 2.4rem)" }}
          animate={{ clipPath: "circle(150% at 50% 2.4rem)" }}
          exit={{ clipPath: "circle(0% at 50% 2.4rem)", transition: { duration: 0.6, ease, delay: 0.15 } }}
          transition={{ duration: 0.8, ease }}
        >
          <nav aria-label="Mobile">
            <ul>
              {navigation(cms).map((item, i) => (
                <li key={item.href} className="overflow-hidden border-b border-line">
                  <motion.div
                    initial={{ y: "110%", rotate: 4 }}
                    animate={{ y: "0%", rotate: 0, transition: { duration: 0.9, ease, delay: 0.25 + i * 0.07 } }}
                    exit={{ y: "-110%", transition: { duration: 0.45, ease, delay: i * 0.03 } }}
                    className="origin-left"
                  >
                    <NavLink
                      href={item.href}
                      onClick={() => ui.set({ menuOpen: false })}
                      aria-current={active === item.href ? "page" : undefined}
                      className="group flex items-baseline justify-between py-3"
                    >
                      <span className="display text-[clamp(3rem,15vw,6rem)] group-aria-[current=page]:text-accent">{item.label}</span>
                      <span className="eyebrow text-muted">0{i + 1}</span>
                    </NavLink>
                  </motion.div>
                </li>
              ))}
            </ul>
          </nav>

          <motion.div
            className="flex flex-wrap items-end justify-between gap-4"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0, transition: { delay: 0.6, duration: 0.8 } }}
            exit={{ opacity: 0, transition: { duration: 0.2 } }}
          >
            <p className="max-w-[16rem] text-sm text-muted">{cms.hero?.[0]?.role}</p>
            {contactLinks.length > 0 && (
              <ul className="flex flex-col gap-1 text-right text-sm">
                {contactLinks.map((l) => (
                  <li key={l.href}>
                    <a href={l.href} className="link-underline" {...(isProfile(l) ? { target: "_blank", rel: "noreferrer" } : {})}>
                      {l.label}
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
