"use client";

import { useRef } from "react";
import { ArrowDown, ArrowUpRight, type LucideIcon } from "lucide-react";
import { motion } from "motion/react";
import Image from "next/image";
import { linksFor } from "@/data/contact";
import { useReducedMotion } from "@/hooks";
import { gsap, useGSAP, MQ } from "@/lib/gsap";
import { Magnetic } from "@/components/animations/Magnetic";
import { RollIcon } from "@/components/animations/RollIcon";
import { SplitReveal } from "@/components/animations/SplitReveal";
import { useContent } from "@/components/ContentProvider";
import { usePortrait } from "@/components/usePortrait";
import { ContactPanel } from "./ContactPanel";

function Action({ href, download, icon, to, solid, children }: { href: string; download?: string; icon: LucideIcon; to: "up-right" | "down"; solid?: boolean; children: string }) {
  const reduce = useReducedMotion();
  return (
    <div data-contact-item className="max-xs:w-full">
      <Magnetic strength={reduce ? 0 : 0.22} className="max-xs:w-full">
        <motion.a
          href={href}
          download={download}
          whileHover={reduce ? undefined : { scale: 1.03 }}
          whileTap={reduce ? undefined : { scale: 0.97 }}
          transition={{ type: "spring", stiffness: 420, damping: 22 }}
          className={`group/roll inline-flex h-12 items-center justify-center gap-2.5 rounded-full px-6 text-[0.95rem] font-semibold transition-colors duration-300 max-xs:w-full ${
            solid ? "bg-accent text-night hover:bg-accent-hover" : "border border-snow/20 text-snow hover:border-accent hover:text-accent"
          }`}
        >
          {children} <RollIcon icon={icon} to={to} size={17} />
        </motion.a>
      </Magnetic>
    </div>
  );
}

export function Contact() {
  const content = useContent();
  const contact = content.contact?.[0] ?? {};
  const resume = content.resume?.[0];
  const photo = usePortrait("contact");
  const email = linksFor(contact).find((link) => link.kind === "email");
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MQ.motion, () => {
        const reveal = (trigger: string) => ({ trigger, start: "top 85%", toggleActions: "play none none none" });
        gsap.from("[data-contact-item]", { y: 20, opacity: 0, duration: 0.5, stagger: 0.07, clearProps: "transform,opacity", scrollTrigger: reveal("[data-contact-intro]") });
        gsap
          .timeline({ scrollTrigger: reveal("[data-contact-panel]") })
          .from("[data-contact-panel]", { y: 36, rotateX: -7, opacity: 0, transformPerspective: 1100, transformOrigin: "50% 100%", duration: 0.5, clearProps: "transform,opacity" })
          .from("[data-contact-row]", { y: 18, opacity: 0, duration: 0.45, stagger: 0.07, clearProps: "transform,opacity" }, 0.12);
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <section ref={root} id="contact" aria-labelledby="contact-title" className="overflow-hidden border-t border-line bg-paper px-gutter py-[clamp(5.25rem,8vw,7.5rem)] text-snow">
      <div className="mx-auto grid max-w-[90rem] items-center gap-x-[6vw] gap-y-12 lg:grid-cols-2">
        <div data-contact-intro>
          {photo && (
            <div data-contact-item className="mb-6 size-20 overflow-hidden rounded-full border border-line bg-surface">
              <Image src={photo.src} unoptimized={photo.unoptimized} style={photo.style} alt={photo.alt} width={160} height={160} className="size-full object-cover" />
            </div>
          )}
          <div data-contact-item className="flex flex-wrap items-center gap-x-4 gap-y-2">
            {contact.eyebrow && <p className="eyebrow text-accent">{contact.eyebrow}</p>}
            {contact.availability && (
              <p className="inline-flex items-center gap-2 rounded-full border border-accent/30 px-3 py-1 text-xs font-medium text-snow/85">
                <span aria-hidden="true" className="size-1.5 rounded-full bg-accent motion-safe:animate-pulse" />
                {contact.availability}
              </p>
            )}
          </div>
          <SplitReveal
            as="h2"
            id="contact-title"
            by="words"
            duration={0.5}
            stagger={0.05}
            className="mt-5 max-w-[11em] font-display text-[clamp(2rem,1.25rem+2.6vw,3.75rem)] leading-[1.1] font-semibold tracking-[-0.035em] text-balance"
          >
            {contact.heading}
          </SplitReveal>
          <p data-contact-item className="mt-5 max-w-[30rem] text-base leading-relaxed text-pretty text-muted">{contact.text}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            {email && contact.emailLabel && (
              <Action href={email.href} icon={ArrowUpRight} to="up-right" solid>
                {contact.emailLabel}
              </Action>
            )}
            {resume?.url && contact.resumeLabel && (
              <Action href={resume.url} download={resume.name} icon={ArrowDown} to="down">
                {contact.resumeLabel}
              </Action>
            )}
          </div>
        </div>
        <div data-contact-panel className="w-full lg:max-w-[40rem] lg:justify-self-end">
          <ContactPanel />
        </div>
      </div>
    </section>
  );
}
