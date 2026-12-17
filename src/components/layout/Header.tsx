"use client";

import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import { usePathname } from "next/navigation";
import { MotionConfig, motion, useMotionValueEvent, useScroll, useSpring } from "motion/react";
import { navigation } from "@/lib/sections";
import { ui, useStore } from "@/lib/store";
import { Magnetic } from "@/components/animations/Magnetic";
import { useContent } from "@/components/ContentProvider";
import { usePortrait } from "@/components/usePortrait";
import { Monogram } from "./Monogram";
import { NavLink } from "./NavLink";
import { MenuToggle, MenuPanel } from "./MobileMenu";

/** A floating pill. It tightens once the page is scrolled and steps out of the way of route transitions. */
export function Header() {
  const cms = useContent();
  const nav = useMemo(() => navigation(cms), [cms]);
  const photo = usePortrait("navigation");
  const pathname = usePathname();
  const [section, setSection] = useState("/home");
  const introDone = useStore(ui, (s) => s.introDone, false);
  const navHidden = useStore(ui, (s) => s.navHidden, false);
  const [compact, setCompact] = useState(false);
  const { scrollY, scrollYProgress } = useScroll();
  useMotionValueEvent(scrollY, "change", (y) => setCompact(y > 80));
  const progress = useSpring(scrollYProgress, { stiffness: 180, damping: 32 });

  useEffect(() => {
    const inWork = pathname === "/work" || pathname.startsWith("/work/");
    if (pathname !== "/home" && !inWork) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const line = Math.max(100, window.innerHeight * 0.38);
      let current = inWork ? "/home#work" : "/home";
      const scope = inWork ? (pathname === "/work" ? "[data-works-page]" : "[data-project-page]") : "[data-portfolio-home]";
      const main = Array.from(document.querySelectorAll(scope)).find((element) => element.getClientRects().length > 0);
      for (const { href } of nav) {
        const id = href.split("#")[1];
        const target = id && main?.querySelector(`#${id}`);
        if (target && target.getBoundingClientRect().top <= line) current = href;
      }
      setSection(`${pathname}:${current}`);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [pathname, nav]);

  if (pathname === "/") return null;
  const active = section.startsWith(`${pathname}:`) ? section.slice(pathname.length + 1) : pathname.startsWith("/work") ? "/home#work" : pathname;

  return (
    <MotionConfig reducedMotion="user">
      <motion.header
        initial={false}
        animate={{ y: introDone && !navHidden ? 0 : -110 }}
        transition={{ type: "spring", stiffness: 150, damping: 22 }}
        className={`pointer-events-none fixed inset-x-0 top-3 z-[80] flex justify-center px-3 text-snow md:top-4 ${introDone ? "" : "[html.js_&]:invisible"}`}
      >
        <div
          className={`pointer-events-auto relative flex w-full items-center justify-between rounded-full border border-line bg-surface shadow-[0_18px_40px_-24px_rgb(0_0_0/0.9)] transition-[max-width,padding] duration-700 ease-[var(--ease-settle)] ${compact ? "max-w-[41rem] py-1 pr-1.5 pl-5 lg:max-w-[45rem]" : "max-w-[44rem] py-1.5 pr-2 pl-6 lg:max-w-[54rem]"}`}
        >
          <NavLink href="/home" aria-label={`${cms.settings?.[0]?.siteName ?? "RK"}, Home`} className="shrink-0 font-display text-xl font-black tracking-tighter text-snow">
            <Monogram height={28} />
          </NavLink>
          <nav aria-label="Main" className="hidden md:block">
            <ul className="flex items-center">
              {nav.map(({ href, label }) => (
                <li key={href}>
                  <Magnetic strength={0.22}>
                    <NavLink href={href} aria-current={active === href ? (href.includes("#") && (pathname === "/home" || href !== "/home#work") ? "location" : "page") : undefined} className="group relative block px-2.5 py-2.5 text-[0.82rem] font-medium whitespace-nowrap text-snow/75 transition-colors hover:text-snow aria-[current]:text-night lg:px-3.5">
                      {active === href && <motion.span layoutId="nav-active" aria-hidden="true" transition={{ type: "spring", stiffness: 320, damping: 30 }} className="absolute inset-x-0 inset-y-1 rounded-full bg-accent" />}
                      <span className="link-underline relative pb-0.5 group-aria-[current]:bg-none">{label}</span>
                    </NavLink>
                  </Magnetic>
                </li>
              ))}
            </ul>
          </nav>
          <div className="flex items-center gap-2">
            {photo && (
              <span className="size-9 shrink-0 overflow-hidden rounded-full bg-surface-raised">
                <Image src={photo.src} unoptimized={photo.unoptimized} style={photo.style} width={36} height={36} alt={photo.alt} className="size-full object-cover object-top grayscale" />
              </span>
            )}
            <MenuToggle />
          </div>
          <span aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-full">
            <motion.span className={`absolute inset-x-0 bottom-0 h-[2px] origin-left bg-accent transition-opacity duration-300 ${compact ? "" : "opacity-0"}`} style={{ scaleX: progress }} />
          </span>
        </div>
        <MenuPanel active={active} />
      </motion.header>
    </MotionConfig>
  );
}
