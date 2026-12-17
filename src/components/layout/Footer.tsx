"use client";

import { useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUp, Link2, MessageCircle, Phone } from "lucide-react";
import { usePathname } from "next/navigation";
import { useContent } from "@/components/ContentProvider";
import { usePortrait } from "@/components/usePortrait";
import { linkList } from "@/lib/content-fields";
import { projectList } from "@/lib/project-list";
import { navigation } from "@/lib/sections";
import { linksFor, isProfile } from "@/data/contact";
import { useCurrentMonth, useReducedMotion } from "@/hooks";
import { gsap, useGSAP, MQ } from "@/lib/gsap";
import { scrollToTarget } from "@/lib/scroll";
import { Magnetic } from "@/components/animations/Magnetic";
import { RollIcon } from "@/components/animations/RollIcon";
import { LinkedIn } from "@/components/icons/LinkedIn";
import { Monogram } from "./Monogram";
import { NavLink } from "./NavLink";

const heading = "eyebrow text-muted";
const list = "mt-3 text-sm text-snow/80 sm:mt-4";
// taller on touch layouts, compact beside a mouse
const item = "link-underline inline-block py-2 transition-colors duration-300 hover:text-accent lg:py-1";

export function Footer() {
  // The opening hero has no footer.
  return usePathname() === "/" ? null : <FooterContent />;
}

function FooterContent() {
  const content = useContent();
  const footer = content.footer?.[0] ?? {};
  const photo = usePortrait("footer");
  // Details left empty here come from Contact.
  const contact = content.contact?.[0] ?? {};
  const links = linksFor({ ...contact, email: footer.email || contact.email, phone: footer.phone || contact.phone, ...(footer.socialLinks ? { linkedin: "", instagram: "", behance: "", whatsapp: "", socialLinks: footer.socialLinks } : {}) });
  const email = links.find((link) => link.kind === "email");
  const quick = links.filter((link) => link.kind !== "email");
  const browse = footer.navigation ? linkList(footer.navigation) : navigation(content);
  const work = footer.selectedWork ? linkList(footer.selectedWork) : projectList(content).slice(0, 6).map((p) => ({ label: p.title, href: p.href }));
  const root = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const year = Math.floor(useCurrentMonth() / 12);
  const pull = reduce ? 0 : 0.3;

  useGSAP(
    () => {
      const el = root.current;
      if (!el) return;
      const mm = gsap.matchMedia();
      mm.add(MQ.motion, () => {
        const tween = gsap.from("[data-footer-item]", { y: 18, opacity: 0, duration: 0.45, stagger: 0.06, clearProps: "transform,opacity", paused: true });
        // The footer stays while the pages above it change height, so it watches for itself
        // instead of relying on a measured scroll position.
        const seen = new IntersectionObserver(([entry]) => {
          if (!entry.isIntersecting) return;
          seen.disconnect();
          tween.play();
        });
        seen.observe(el);
        return () => seen.disconnect();
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <footer ref={root} className="border-t border-line bg-paper px-gutter text-snow">
      <div className="mx-auto max-w-[90rem]">
        <div className="grid gap-x-8 gap-y-9 py-10 sm:grid-cols-2 lg:grid-cols-[1.25fr_1fr_1fr_auto] lg:gap-x-12">
          <div data-footer-item className="flex items-start gap-4">
            <Magnetic strength={pull}>
              <NavLink href="/home" aria-label={`${footer.name}, home`} className="grid h-11 min-w-11 place-items-center rounded-xl border border-line bg-surface font-display text-base font-bold tracking-[-0.04em] text-snow transition-colors duration-300 hover:border-accent/60">
                <span aria-hidden="true"><Monogram height={26} /></span>
              </NavLink>
            </Magnetic>
            <div>
              {photo && (
                <div className="mb-3 size-14 overflow-hidden rounded-full border border-line bg-surface">
                  <Image src={photo.src} unoptimized={photo.unoptimized} style={photo.style} alt={photo.alt} width={112} height={112} className="size-full object-cover" />
                </div>
              )}
              <p className="font-display text-base leading-6 font-semibold tracking-[-0.01em]">{footer.name}</p>
              <p className="text-sm leading-5 text-muted">{footer.role}</p>
            </div>
          </div>

          <nav data-footer-item aria-label="Footer">
            <h2 className={heading}>{footer.navigationTitle}</h2>
            <ul className={`${list} grid max-w-[18rem] grid-cols-2 gap-x-6`}>
              {browse.map(({ href, label }) => (
                <li key={href}>
                  <NavLink href={href} className={item}>{label}</NavLink>
                </li>
              ))}
            </ul>
          </nav>

          <div data-footer-item>
            <h2 className={heading}>{footer.workTitle}</h2>
            <ul className={list}>
              {work.map(({ href, label }) => (
                <li key={href}>
                  <Link href={href} className={item}>{label}</Link>
                </li>
              ))}
            </ul>
          </div>

          <div data-footer-item>
            <h2 className={heading}>{footer.contactTitle}</h2>
            {email && (
              <p className={list}>
                <a href={email.href} className={`${item} [overflow-wrap:anywhere]`}>{email.value}</a>
              </p>
            )}
            <div className="mt-3 flex flex-wrap items-center gap-2.5 lg:max-w-[18rem]">
              {quick.map((link) => {
                const Icon = link.kind === "phone" ? Phone : link.kind === "linkedin" ? LinkedIn : link.kind === "whatsapp" ? MessageCircle : Link2;
                return (
                  <Magnetic key={link.href} strength={pull}>
                    <a
                      href={link.href}
                      aria-label={isProfile(link) ? `${link.label} (opens in a new tab)` : `Call ${link.value}`}
                      {...(isProfile(link) ? { target: "_blank", rel: "noreferrer" } : {})}
                      className="grid size-11 place-items-center rounded-full border border-snow/15 text-snow/80 transition-colors duration-300 hover:border-accent hover:text-accent lg:size-10"
                    >
                      <Icon size={16} aria-hidden="true" />
                    </a>
                  </Magnetic>
                );
              })}
              <Magnetic strength={pull}>
                <button
                  type="button"
                  onClick={() => scrollToTarget(0)}
                  className="group/roll inline-flex h-11 items-center gap-2 rounded-full border border-snow/15 px-4 text-[0.8rem] font-medium text-snow/80 transition-colors duration-300 hover:border-accent hover:text-accent lg:h-10"
                >
                  Back to top <RollIcon icon={ArrowUp} to="up" size={14} />
                </button>
              </Magnetic>
            </div>
          </div>
        </div>
        <p data-footer-item className="border-t border-line py-5 text-xs text-muted">
          {footer.copyright?.replaceAll("{year}", String(year))}
        </p>
      </div>
    </footer>
  );
}
