"use client";

import Image from "next/image";
import { useRef, type ReactNode } from "react";
import { Mail, Phone } from "lucide-react";
import { lines, linkList } from "@/lib/content-fields";
import { picture, isExternal } from "@/lib/pictures";
import { linksFor, isProfile } from "@/data/contact";
import { gsap, useGSAP, MQ, queueRefresh, warmImages } from "@/lib/gsap";
import { SplitReveal } from "@/components/animations/SplitReveal";
import { useContent } from "@/components/ContentProvider";
import { usePortrait } from "@/components/usePortrait";

function highlight(text: string, phrases: readonly string[]) {
  const parts: ReactNode[] = [];
  let rest = text;
  let key = 0;
  while (rest.length) {
    let first = -1;
    let found = "";
    for (const p of phrases) {
      const i = rest.indexOf(p);
      if (i !== -1 && (first === -1 || i < first)) {
        first = i;
        found = p;
      }
    }
    if (first === -1) {
      parts.push(rest);
      break;
    }
    parts.push(rest.slice(0, first));
    parts.push(
      <span key={key++} className="text-accent">
        {found}
      </span>,
    );
    rest = rest.slice(first + found.length);
  }
  return parts;
}

/** Short marks for the social links (no brand logos are used). */
const socialMark: Record<string, string> = { instagram: "IG", linkedin: "in", behance: "Bē", whatsapp: "WA" };

/**
 * About: "Designing experiences / that make sense." over the original portrait on a slate
 * panel and the original introduction (Portfolio.pdf, page 2). The panel is unmasked
 * from below, the portrait drifts inside it with the scroll and turns towards the
 * pointer; the intro rises line by line; the name is written out like a signature.
 */
export function About() {
  const content = useContent();
  const about = content.about?.[0] ?? {};
  const labels = content.labels?.[0] ?? {};
  const portrait = usePortrait("about");
  const own = linkList(about.socialLinks).map((l) => ({ kind: "other" as const, label: l.label, value: l.href, href: l.href }));
  const links = own.length ? own : linksFor(content.contact?.[0]);
  const [first = "", ...last] = (about.name ?? "").split(" ");
  const [intro = "", ...paragraphs] = lines(about.paragraphs);
  const highlights = lines(about.highlights);
  const approach = lines(about.approach);
  const signature = picture(content, about.signature);
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      queueRefresh();
      const el = root.current;
      if (!el) return;
      const mm = gsap.matchMedia();
      mm.add(MQ.reduce, () => {
        el.querySelectorAll<HTMLElement>("[data-signature]").forEach((n) => (n.style.clipPath = "none"));
      });
      mm.add(MQ.motion, () => {
        const card = el.querySelector<HTMLElement>("[data-about-card]");
        if (card) {
          warmImages(card);
          gsap.fromTo(
            card,
            { clipPath: "inset(100% 0% 0% 0% round 4px)" },
            { clipPath: "inset(0% 0% 0% 0% round 4px)", duration: 1.6, ease: "cine", scrollTrigger: { trigger: card, start: "top 82%", toggleActions: "play none none none" } },
          );
          gsap.fromTo(
            "[data-about-photo]",
            { yPercent: 12, scale: 1.12 },
            { yPercent: -4, scale: 1, ease: "none", scrollTrigger: { trigger: card, start: "top bottom", end: "bottom top", scrub: true } },
          );
          gsap.from("[data-about-plate] > *", {
            y: 24,
            opacity: 0,
            duration: 1,
            stagger: 0.08,
            scrollTrigger: { trigger: card, start: "top 60%", toggleActions: "play none none none" },
          });
        }

        // the signature writes itself, then the pen stroke under it
        gsap
          .timeline({ scrollTrigger: { trigger: "[data-signature-wrap]", start: "top 85%", toggleActions: "play none none none" } })
          .fromTo("[data-signature]", { clipPath: "inset(-20% 100% -20% 0%)" }, { clipPath: "inset(-20% 0% -20% 0%)", duration: 2, ease: "power2.inOut" })
          .fromTo("[data-signature-line]", { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1, ease: "power2.out" }, 1.3);

        gsap.from("[data-about-item]", {
          y: 40,
          opacity: 0,
          duration: 1,
          stagger: 0.08,
          scrollTrigger: { trigger: "[data-about-items]", start: "top 88%", toggleActions: "play none none none" },
        });

        // depth: the card turns towards the pointer, the portrait moves against it
        let onMove: ((e: PointerEvent) => void) | null = null;
        const tilt = el.querySelector<HTMLElement>("[data-about-tilt]");
        const photo = el.querySelector<HTMLElement>("[data-about-depth]");
        if (tilt && photo && window.matchMedia(MQ.fine).matches) {
          const rx = gsap.quickTo(tilt, "rotationX", { duration: 1.2, ease: "power3" });
          const ry = gsap.quickTo(tilt, "rotationY", { duration: 1.2, ease: "power3" });
          const px = gsap.quickTo(photo, "x", { duration: 1.2, ease: "power3" });
          const py = gsap.quickTo(photo, "y", { duration: 1.2, ease: "power3" });
          onMove = (e: PointerEvent) => {
            const r = tilt.getBoundingClientRect();
            if (r.bottom < 0 || r.top > window.innerHeight) return;
            const x = gsap.utils.clamp(-1, 1, (e.clientX - (r.left + r.width / 2)) / r.width);
            const y = gsap.utils.clamp(-1, 1, (e.clientY - (r.top + r.height / 2)) / r.height);
            rx(-y * 7);
            ry(x * 9);
            px(-x * 14);
            py(-y * 8);
          };
          window.addEventListener("pointermove", onMove, { passive: true });
        }
        return () => {
          if (onMove) window.removeEventListener("pointermove", onMove);
        };
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <section ref={root} id="about" aria-labelledby="about-title" className="relative scroll-mt-[var(--nav-h)] overflow-hidden border-t border-snow/10 bg-paper px-gutter py-[clamp(2.25rem,6svh,4.5rem)]">
      <SplitReveal as="h2" id="about-title" className="portfolio-heading text-[clamp(2.2rem,4.2vw,4.25rem)] text-snow">
        {about.heading} <br />
        <span className="text-accent">{about.accentHeading}</span>
      </SplitReveal>

      <div className="mt-7 grid max-w-6xl items-center gap-6 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.7fr)] lg:gap-12">
        {portrait && (
          <div className="mx-auto w-full max-w-[18rem] [perspective:1200px] sm:max-w-[min(23rem,49svh)]">
            <div data-about-tilt className="[transform-style:preserve-3d]">
              <div data-about-card className="relative aspect-[4/5] overflow-hidden rounded-[4px] bg-surface">
                {/* light inside the panel */}
                <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(circle_at_50%_35%,var(--color-surface-raised),transparent_60%)]" />
                <div data-about-depth className="absolute inset-0">
                  <div data-about-photo className="absolute inset-x-0 -bottom-[4%] top-[6%]">
                    <Image
                      src={portrait.src}
                      unoptimized={portrait.unoptimized}
                      style={portrait.style}
                      alt={portrait.alt || `Portrait of ${about.name}`}
                      fill
                      sizes="(min-width: 1024px) 30vw, 80vw"
                      className="object-contain object-bottom grayscale contrast-[1.05]"
                    />
                  </div>
                </div>
                <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-[42%] bg-[linear-gradient(to_top,color-mix(in_srgb,var(--color-paper)_85%,transparent),transparent)]" />
                <div data-about-plate className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-5 sm:p-7">
                  <div>
                    <p className="portfolio-heading text-[clamp(1.3rem,2vw,1.8rem)] text-snow">{first} <span className="text-accent">{last.join(" ")}</span></p>
                    <p className="mt-2 text-[0.8rem] font-medium text-accent">{about.role}</p>
                  </div>
                  {links.length > 0 && (
                    <ul className="flex flex-wrap justify-end gap-1.5">
                      {links.map((l) => {
                        return (
                          <li key={l.href}>
                            <a
                              href={l.href}
                              aria-label={l.label}
                              data-cursor="link"
                              className="flex size-9 items-center justify-center rounded-full bg-paper/50 text-snow backdrop-blur-md transition-colors hover:bg-accent hover:text-night"
                              {...(isProfile(l) ? { target: "_blank", rel: "noreferrer" } : {})}
                            >
                              {l.kind === "email" && <Mail className="size-4" strokeWidth={1.75} />}
                              {l.kind === "phone" && <Phone className="size-4" strokeWidth={1.75} />}
                              {l.kind !== "email" && l.kind !== "phone" && <span className="text-[0.72rem] font-semibold">{socialMark[l.kind] ?? l.label.slice(0, 2)}</span>}
                            </a>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="min-w-0">
          <p className="eyebrow mb-3 flex items-center gap-3 text-muted">
            <span aria-hidden="true" className="inline-block h-px w-6 bg-accent" />
            {["About", about.greeting].filter(Boolean).join(" — ")}
          </p>
          <SplitReveal as="p" className="font-display text-[clamp(0.95rem,1.25vw,1.2rem)] leading-relaxed font-medium text-snow/90">
            {highlight(intro, highlights)}
          </SplitReveal>
          {paragraphs.map((text) => (
            <SplitReveal key={text} as="p" className="mt-3 text-[0.95rem] leading-relaxed text-muted">
              {highlight(text, highlights)}
            </SplitReveal>
          ))}
          {about.summary && (
            <SplitReveal as="p" className="mt-3 border-l-2 border-accent/60 pl-4 text-[0.95rem] leading-relaxed text-snow/85">
              {about.summary}
            </SplitReveal>
          )}

          {(highlights.length > 0 || approach.length > 0) && (
            <div data-about-items className="mt-5 grid grid-cols-2 gap-4 border-t border-line pt-4">
              {highlights.length > 0 && (
                <div data-about-item>
                  <h3 className="eyebrow text-muted">{labels.specializationTitle}</h3>
                  <ul className="mt-2 space-y-1 font-display text-sm font-semibold tracking-[-0.03em]">
                    {highlights.map((s) => (
                      <li key={s}>{s}</li>
                    ))}
                  </ul>
                </div>
              )}
              {approach.length > 0 && (
                <div data-about-item>
                  <h3 className="eyebrow text-muted">{labels.approachTitle}</h3>
                  <ol className="mt-2 space-y-1">
                    {approach.map((a, i) => (
                      <li key={a} className="flex items-baseline gap-2 text-sm">
                        <span className="eyebrow text-accent">0{i + 1}</span>
                        {a}
                      </li>
                    ))}
                  </ol>
                </div>
              )}
            </div>
          )}

          <div data-signature-wrap className="relative mt-3 inline-block">
            <span className="sr-only">Signed, {about.name}</span>
            <p data-signature aria-hidden="true" className="font-script text-[clamp(2.1rem,4vw,3rem)] leading-[1.1] text-accent [html.js_&]:[clip-path:inset(-20%_100%_-20%_0%)]">
              {signature ? <Image src={signature.src} unoptimized={isExternal(signature.src)} alt="" width={signature.width} height={signature.height} className="h-[clamp(3.5rem,6vw,5rem)] w-auto object-contain" /> : about.name}
            </p>
            <svg aria-hidden="true" viewBox="0 0 300 20" preserveAspectRatio="none" className="-mt-2 h-4 w-[85%] overflow-visible">
              <path
                data-signature-line
                d="M2 14 C 60 4, 140 18, 210 8 S 290 6, 298 10"
                pathLength="1"
                fill="none"
                stroke="var(--color-accent)"
                strokeWidth="2"
                strokeLinecap="round"
                strokeDasharray="1"
              />
            </svg>
          </div>
        </div>
      </div>
    </section>
  );
}
