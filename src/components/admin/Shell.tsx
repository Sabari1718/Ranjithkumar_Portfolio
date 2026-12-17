"use client";

import * as Menu from "@radix-ui/react-dropdown-menu";
import { Command } from "cmdk";
import { motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import {
  AtSign, Briefcase, Clapperboard, Contact, ExternalLink, Eye, FileUser, FolderKanban, GraduationCap, Images, LayoutDashboard, LogOut, Menu as MenuIcon,
  MonitorPlay, Palette, PanelBottom, PanelLeftClose, PanelLeftOpen, Plus, Search, Settings, ShieldCheck, Shapes, SquareUserRound, Sparkles, Stamp, Trash2, Type, UserRound, Wrench,
  type LucideIcon,
} from "lucide-react";
import { logout } from "@/app/admin/actions";
import { Button, ConfirmProvider, Drawer, Modal, useConfirm } from "./ui";
import { hasUnsaved, leaveQuestion } from "./unsaved";

type Place = { href: string; label: string; icon: LucideIcon };
const menu: { title: string; items: Place[] }[] = [
  { title: "", items: [{ href: "/admin", label: "Dashboard", icon: LayoutDashboard }] },
  {
    title: "Work",
    items: [
      { href: "/admin/projects", label: "Projects", icon: FolderKanban },
      { href: "/admin/videos", label: "Video projects", icon: Clapperboard },
      { href: "/admin/artwork", label: "Artwork pieces", icon: Shapes },
      { href: "/admin/brandCase", label: "AquaPure case study", icon: Stamp },
    ],
  },
  {
    title: "Pages",
    items: [
      { href: "/admin/opening", label: "Opening screen", icon: MonitorPlay },
      { href: "/admin/hero", label: "Hero section", icon: Sparkles },
      { href: "/admin/services", label: "Services", icon: Briefcase },
      { href: "/admin/about", label: "About me", icon: UserRound },
      { href: "/admin/contact", label: "Contact", icon: AtSign },
      { href: "/admin/footer", label: "Footer", icon: PanelBottom },
      { href: "/admin/labels", label: "Section headings", icon: Type },
    ],
  },
  {
    title: "Career",
    items: [
      { href: "/admin/experience", label: "Experience", icon: Contact },
      { href: "/admin/education", label: "Education", icon: GraduationCap },
      { href: "/admin/skills", label: "Skills", icon: Palette },
      { href: "/admin/tools", label: "Software tools", icon: Wrench },
      { href: "/admin/resume", label: "Resume", icon: FileUser },
    ],
  },
  {
    title: "Files",
    items: [
      { href: "/admin/photos", label: "Photo manager", icon: SquareUserRound },
      { href: "/admin/media", label: "Media library", icon: Images },
    ],
  },
  {
    title: "Site",
    items: [
      { href: "/admin/settings", label: "Website settings", icon: Settings },
      { href: "/admin/trash", label: "Trash", icon: Trash2 },
      { href: "/admin/security", label: "Account & security", icon: ShieldCheck },
    ],
  },
];
const places = menu.flatMap((group) => group.items);
const additions: Place[] = [
  { href: "/admin/projects?new=1", label: "Add new project", icon: Plus },
  { href: "/admin/videos?new=1", label: "Add new video", icon: Plus },
  { href: "/admin/experience?new=1", label: "Add new experience", icon: Plus },
  { href: "/admin/education?new=1", label: "Add new education", icon: Plus },
  { href: "/admin/skills?new=1", label: "Add new skill", icon: Plus },
  { href: "/admin/services?new=1", label: "Add new service", icon: Plus },
];

/** The folded sidebar is a preference of this browser only. */
const KEY = "rk-admin-folded";
const listeners = new Set<() => void>();
const subscribe = (run: () => void) => {
  listeners.add(run);
  return () => listeners.delete(run);
};
const isFolded = () => {
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
};
function setFolded(next: boolean) {
  try {
    localStorage.setItem(KEY, next ? "1" : "0");
  } catch {}
  listeners.forEach((run) => run());
}

export function Shell({ email, children }: { email: string; children: ReactNode }) {
  return (
    <ConfirmProvider>
      <Frame email={email}>{children}</Frame>
    </ConfirmProvider>
  );
}

function Frame({ email, children }: { email: string; children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const ask = useConfirm();
  const reduce = useReducedMotion();
  const folded = useSyncExternalStore(subscribe, isFolded, () => false);
  const [drawer, setDrawer] = useState(false);
  const [finder, setFinder] = useState(false);
  const aside = useRef<HTMLElement>(null);
  const here = places.find((p) => p.href === pathname) ?? places[0];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== "k" || !(e.ctrlKey || e.metaKey)) return;
      e.preventDefault();
      setFinder((open) => !open);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Keep the current page in sight in the menu.
  useEffect(() => {
    aside.current?.querySelector("[aria-current]")?.scrollIntoView({ block: "nearest" });
  }, [pathname]);

  /** Every way out of a page asks first when a form is not saved. */
  const go = async (href: string) => {
    if (hasUnsaved() && !(await ask(leaveQuestion))) return;
    setDrawer(false);
    setFinder(false);
    router.push(href);
  };
  const signOut = async () => {
    if (hasUnsaved() && !(await ask(leaveQuestion))) return;
    await logout();
  };

  const nav = (narrow: boolean) => (
    <nav aria-label="Admin" className="ad-scroll min-h-0 flex-1 overflow-x-hidden overflow-y-auto px-3 pb-6">
      {menu.map((group) => (
        <div key={group.title} className="mt-4 first:mt-1">
          {group.title && <p className={`mb-1 px-3 text-[0.7rem] font-semibold tracking-wide text-[#6d7782] ${narrow ? "invisible" : ""}`}>{group.title}</p>}
          <ul className="space-y-0.5">
            {group.items.map(({ href, label, icon: Icon }) => {
              const active = pathname === href;
              return (
                <li key={href}>
                  <Link
                    href={href}
                    title={narrow ? label : undefined}
                    aria-current={active ? "page" : undefined}
                    onNavigate={(e) => {
                      if (!hasUnsaved()) return setDrawer(false);
                      e.preventDefault();
                      void go(href);
                    }}
                    className={`group relative flex h-10 items-center gap-3 rounded-xl px-3 font-medium whitespace-nowrap transition-colors ${active ? "text-night" : "text-snow/75 hover:bg-white/5 hover:text-snow"}`}
                  >
                    {active && <motion.span layoutId={drawer ? "ad-here-drawer" : "ad-here"} transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 36 }} className="absolute inset-0 rounded-xl bg-accent" />}
                    <Icon size={18} strokeWidth={1.9} aria-hidden="true" className="relative shrink-0 transition-transform duration-300 group-hover:scale-110" />
                    <span className={`relative transition-opacity duration-200 ${narrow ? "opacity-0" : ""}`}>{label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
  const brand = (
    <span className="font-display text-xl font-black tracking-tighter">
      RK<span className="text-accent">.</span>
    </span>
  );

  return (
    <div className="flex min-h-svh">
      <motion.aside
        ref={aside}
        initial={false}
        animate={{ width: folded ? 68 : 256 }}
        transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 320, damping: 36 }}
        className="sticky top-0 hidden h-svh shrink-0 flex-col overflow-hidden border-r border-[var(--ad-edge)] bg-[var(--ad-panel)] lg:flex"
      >
        <div className="flex h-16 shrink-0 items-center gap-2.5 px-5 whitespace-nowrap">
          {brand}
          <span className={`font-medium text-muted transition-opacity ${folded ? "opacity-0" : ""}`}>Admin studio</span>
        </div>
        {nav(folded)}
        <button type="button" onClick={() => setFolded(!folded)} className="flex h-12 shrink-0 items-center gap-3 border-t border-[var(--ad-edge)] px-6 whitespace-nowrap text-muted transition-colors hover:text-snow" aria-expanded={!folded} aria-label={folded ? "Widen the menu" : "Fold the menu"}>
          {folded ? <PanelLeftOpen size={18} className="shrink-0" /> : <PanelLeftClose size={18} className="shrink-0" />}
          <span className={folded ? "opacity-0" : ""}>Fold menu</span>
        </button>
      </motion.aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-40 flex h-16 shrink-0 items-center gap-2 border-b border-[var(--ad-edge)] bg-[var(--ad-bg)]/95 px-4 sm:gap-3 sm:px-7">
          <Button kind="quiet" size="icon" className="lg:!hidden" aria-label="Open the menu" onClick={() => setDrawer(true)}>
            <MenuIcon size={19} />
          </Button>
          <p className="min-w-0 truncate font-display font-semibold tracking-[-0.02em]">{here.label}</p>
          <button type="button" onClick={() => setFinder(true)} aria-label="Find a page (Ctrl K)" className="ml-auto flex h-10 items-center gap-2.5 rounded-xl border border-[var(--ad-edge)] bg-[var(--ad-panel)] px-3 text-muted transition-colors hover:border-[#46505c] hover:text-snow">
            <Search size={16} />
            <span className="hidden pr-8 sm:inline">Find a page</span>
            <kbd className="hidden rounded border border-[var(--ad-edge)] px-1.5 text-[0.7rem] sm:inline">Ctrl K</kbd>
          </button>
          <a href="/home" target="_blank" className="ad-btn max-md:!hidden">
            <ExternalLink size={15} /> View site
          </a>
          <Menu.Root>
            <Menu.Trigger aria-label="Account" className="grid size-10 shrink-0 place-items-center rounded-full bg-accent font-display font-bold text-night uppercase">
              {email[0]}
            </Menu.Trigger>
            <Menu.Portal>
              <Menu.Content className="ad-layer ad-menu" align="end" sideOffset={8}>
                <p className="max-w-64 truncate px-3 py-2 text-[0.8rem] text-muted">{email}</p>
                <Menu.Item asChild className="ad-menu-item">
                  <a href="/admin/preview?path=/home" target="_blank">
                    <Eye size={15} /> Preview drafts
                  </a>
                </Menu.Item>
                <Menu.Item className="ad-menu-item" onSelect={() => void go("/admin/security")}>
                  <ShieldCheck size={15} /> Account & security
                </Menu.Item>
                <Menu.Item className="ad-menu-item" data-danger="" onSelect={() => void signOut()}>
                  <LogOut size={15} /> Sign out
                </Menu.Item>
              </Menu.Content>
            </Menu.Portal>
          </Menu.Root>
        </header>
        <main id="main" className="mx-auto w-full max-w-[78rem] flex-1 px-4 py-7 sm:px-7 sm:py-9">
          {children}
        </main>
      </div>

      <Drawer side="left" open={drawer} onClose={() => setDrawer(false)} title="Admin studio">
        {nav(false)}
      </Drawer>

      <Modal open={finder} onClose={() => setFinder(false)} title="Find a page">
        <Command className="px-3 pb-3" label="Find a page">
          <Command.Input autoFocus className="ad-input" placeholder="Type a page or an action" />
          <Command.List className="ad-scroll mt-2 max-h-[50svh] overflow-y-auto">
            <Command.Empty className="py-8 text-center text-muted">Nothing found.</Command.Empty>
            {[...additions, ...places].map(({ href, label, icon: Icon }) => (
              <Command.Item key={href} value={label} onSelect={() => void go(href)} className="ad-menu-item">
                <Icon size={16} className="shrink-0 text-accent" /> {label}
              </Command.Item>
            ))}
          </Command.List>
        </Command>
      </Modal>
    </div>
  );
}
