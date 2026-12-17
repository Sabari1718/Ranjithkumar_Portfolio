"use client";

import { useRef } from "react";
import { ArrowUpRight, Link2, Mail, MessageCircle, Phone } from "lucide-react";
import { linksFor, isProfile } from "@/data/contact";
import { gsap, useGSAP, MQ } from "@/lib/gsap";
import { RollIcon } from "@/components/animations/RollIcon";
import { Tilt } from "@/components/animations/Tilt";
import { LinkedIn } from "@/components/icons/LinkedIn";
import { useContent } from "@/components/ContentProvider";
import { CopyEmail } from "./CopyEmail";

const icons = { email: Mail, phone: Phone, whatsapp: MessageCircle, linkedin: LinkedIn, instagram: Link2, behance: Link2, other: Link2 };

/** An address too long for its line breaks before the @, not in the middle of a word. */
function EmailText({ value }: { value: string }) {
  const at = value.indexOf("@");
  return (
    <>
      {value.slice(0, at)}
      <wbr />
      {value.slice(at)}
    </>
  );
}

/**
 * The contact details. With a mouse, one soft light follows the pointer behind the panel:
 * it shows through the hairline border and faintly through the surface. A highlight
 * glides from row to row, and the panel leans very slightly.
 */
export function ContactPanel() {
  const content = useContent();
  const contactLinks = linksFor(content.contact?.[0]);
  const owner = content.settings?.[0]?.siteName;

  const root = useRef<HTMLDivElement>(null);

  useGSAP(
    (_, contextSafe) => {
      const el = root.current;
      if (!el || !contextSafe) return;
      const light = el.querySelector("[data-light]");
      const marker = el.querySelector("[data-marker]");
      const mm = gsap.matchMedia();
      mm.add({ fine: MQ.fine, reduce: MQ.reduce }, ({ conditions }) => {
        if (!conditions?.fine) return;
        const still = Boolean(conditions.reduce);
        const toX = gsap.quickTo(light, "x", { duration: 0.4, ease: "power3.out" });
        const toY = gsap.quickTo(light, "y", { duration: 0.4, ease: "power3.out" });
        let shown = false;

        const onMove = (e: PointerEvent) => {
          if (still) return;
          const r = el.getBoundingClientRect();
          toX(e.clientX - r.left);
          toY(e.clientY - r.top);
        };
        const mark = (e: Event) => {
          const row = (e.target as Element).closest<HTMLElement>("li");
          if (!row) return;
          const place = { y: row.offsetTop, height: row.offsetHeight };
          if (shown && !still) gsap.to(marker, { ...place, opacity: 1, duration: 0.35, overwrite: true });
          else {
            gsap.set(marker, place);
            gsap.to(marker, { opacity: 1, duration: 0.2, overwrite: true });
          }
          shown = true;
        };
        const clear = () => {
          shown = false;
          gsap.to(marker, { opacity: 0, duration: 0.25, overwrite: true });
        };

        el.addEventListener("pointermove", onMove, { passive: true });
        el.addEventListener("pointerover", mark);
        el.addEventListener("focusin", mark);
        el.addEventListener("pointerleave", clear);
        el.addEventListener("focusout", clear);
        return () => {
          el.removeEventListener("pointermove", onMove);
          el.removeEventListener("pointerover", mark);
          el.removeEventListener("focusin", mark);
          el.removeEventListener("pointerleave", clear);
          el.removeEventListener("focusout", clear);
        };
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <Tilt max={2.5}>
      <div ref={root} className="group/panel relative overflow-hidden rounded-[20px] bg-line p-px">
        <span
          data-light
          aria-hidden="true"
          className="pointer-events-none absolute -top-44 -left-44 size-[22rem] rounded-full bg-[radial-gradient(closest-side,var(--color-accent),transparent)] opacity-0 transition-opacity duration-300 motion-safe:group-hover/panel:opacity-100"
        />
        <div className="relative overflow-hidden rounded-[19px] bg-surface/95">
          <span data-marker aria-hidden="true" className="pointer-events-none absolute top-0 left-0 w-full border-l-2 border-accent bg-snow/[0.035] opacity-0" />
          <ul className="relative divide-y divide-line">
            {contactLinks.map((link) => {
              const Icon = icons[link.kind];
              const profile = isProfile(link);
              return (
                <li key={link.href} data-contact-row className="group/roll relative flex gap-4 p-5 sm:items-center sm:px-7 sm:py-6 lg:max-xl:px-5">
                  <span aria-hidden="true" className="grid size-11 shrink-0 place-items-center rounded-xl border border-line bg-paper text-accent">
                    <Icon size={18} />
                  </span>
                  <div className="flex min-w-0 flex-1 flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <a
                      href={link.href}
                      {...(profile ? { target: "_blank", rel: "noreferrer" } : {})}
                      // the link covers its whole row
                      className="min-w-0 after:absolute after:inset-0 after:content-[''] focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:-outline-offset-4 focus-visible:after:outline-accent"
                    >
                      <span className="block text-[0.8rem] leading-5 text-muted">{link.label}</span>
                      <span className="mt-0.5 block text-base leading-6 font-medium text-snow transition-colors duration-300 [overflow-wrap:anywhere] group-hover/roll:text-accent lg:text-[1.0625rem]">
                        {link.kind === "whatsapp" || link.kind === "other" ? link.value : profile ? `${owner} — ${link.label}` : link.kind === "email" ? <EmailText value={link.value} /> : link.value}
                      </span>
                      {profile && <span className="sr-only"> (opens in a new tab)</span>}
                    </a>
                    {link.kind === "email" && <CopyEmail email={link.value} className="z-10" />}
                  </div>
                  <span className="pointer-events-none absolute top-5 right-5 text-muted transition-colors duration-300 group-hover/roll:text-accent sm:static">
                    <RollIcon icon={ArrowUpRight} size={18} />
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </Tilt>
  );
}
