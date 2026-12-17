"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { Maximize2 } from "lucide-react";
import { useContent } from "@/components/ContentProvider";
import { artwork } from "@/lib/artworks";
import { isExternal } from "@/lib/pictures";
import { gsap, useGSAP, MQ, ScrollTrigger, queueRefresh } from "@/lib/gsap";
import { velocity } from "@/lib/velocity";
import { Tilt } from "@/components/animations/Tilt";
import { Lightbox, type LightboxItem } from "./Lightbox";

/**
 * The logo exhibition: the logos on white cards (as in the portfolio, so colours and
 * proportions are untouched) hung on a wall in 3D. The wall turns towards the pointer,
 * leans with the scroll speed, cards swing in as they arrive, lift under the Play
 * cursor and open in a fullscreen viewer.
 */
export function LogoFolio({ slug, title }: { slug: string; title: string }) {
  const logoWorks = artwork(useContent(), slug);
  const items: LightboxItem[] = logoWorks.map((l) => ({
    key: l.slug,
    image: l.image,
    alt: `${l.name} logo`,
    title: l.name,
    caption: "Logo design",
  }));
  const root = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState<number | null>(null);

  useGSAP(
    () => {
      queueRefresh();
      const mm = gsap.matchMedia();
      mm.add(`${MQ.motion} and ${MQ.fine}`, () => {
        const wall = root.current;
        if (!wall) return;
        const rx = gsap.quickTo(wall, "rotationX", { duration: 1.4, ease: "power3" });
        const ry = gsap.quickTo(wall, "rotationY", { duration: 1.4, ease: "power3" });
        const onMove = (e: PointerEvent) => {
          rx(((e.clientY / innerHeight) * 2 - 1) * -4);
          ry(((e.clientX / innerWidth) * 2 - 1) * 5);
        };
        let skew = 0;
        const lean = () => {
          skew += (gsap.utils.clamp(-4, 4, velocity.get() * 0.12) - skew) * 0.1;
          gsap.set(wall, { skewY: skew * 0.4 });
        };
        window.addEventListener("pointermove", onMove, { passive: true });
        gsap.ticker.add(lean);
        return () => {
          window.removeEventListener("pointermove", onMove);
          gsap.ticker.remove(lean);
        };
      });
      mm.add(MQ.motion, () => {
        const cards = gsap.utils.toArray<HTMLElement>("[data-logo-card]");
        gsap.set(cards, { rotationX: -75, yPercent: 30, opacity: 0, transformOrigin: "50% 100%" });
        ScrollTrigger.batch(cards, {
          start: "top 92%",
          onEnter: (batch) =>
            gsap.to(batch, { rotationX: 0, yPercent: 0, opacity: 1, duration: 1.3, stagger: 0.08, ease: "settle", overwrite: true }),
        });
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <section aria-label="Logo folio" className="px-gutter pt-[10vh] pb-[12vh] [perspective:1800px]">
      <header className="mb-[6vh] flex items-end justify-between gap-6">
        <h2 className="case-heading">{title}</h2>
        <p className="eyebrow case-meta text-muted tabular-nums">{String(logoWorks.length).padStart(2, "0")} {logoWorks.length === 1 ? "logo" : "logos"}</p>
      </header>
        <div ref={root} className="grid grid-cols-2 gap-3 [transform-style:preserve-3d] md:grid-cols-3 md:gap-4 lg:grid-cols-4 lg:gap-5">
          {logoWorks.map((logo, i) => (
            <div key={logo.slug} data-logo-card className="[transform-style:preserve-3d]">
              <Tilt max={10} className="h-full">
                <button
                  type="button"
                  onClick={() => setOpen(i)}
                  className="group relative block aspect-[4/3] w-full overflow-hidden rounded-[3px] bg-white text-left shadow-[0_20px_40px_-24px_rgba(0,0,0,0.9)] transition-[translate,box-shadow] duration-700 ease-[var(--ease-settle)] hover:-translate-y-1.5 hover:shadow-[0_40px_70px_-28px_rgba(0,0,0,1)]"
                  aria-label={`${logo.name} — open fullscreen`}
                  data-cursor="play"
                >
                  <span className="absolute inset-0 transition-transform duration-[900ms] ease-[var(--ease-settle)] [transform:translate3d(calc(var(--tilt-x,0)*6px),calc(var(--tilt-y,0)*6px),0)] group-hover:scale-[1.06] group-focus-visible:scale-[1.06]">
                    <Image
                      src={logo.image.src} unoptimized={isExternal(logo.image.src)}
                      alt={`${logo.name} logo`}
                      fill
                      sizes="(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw"
                      quality={90}
                      className="object-contain"
                    />
                  </span>
                  <span className="eyebrow absolute top-3 left-3 text-[0.75rem] text-night/45 tabular-nums">{String(i + 1).padStart(2, "0")}</span>
                  <Maximize2
                    aria-hidden="true"
                    className="absolute top-3 right-3 size-3.5 text-night/0 transition-colors duration-500 group-hover:text-night/50"
                    strokeWidth={1.5}
                  />
                  {/* Brand name rises in on hover / focus; always visible on touch. */}
                  <span className="absolute inset-x-0 bottom-0 overflow-hidden">
                    <span className="flex translate-y-0 items-center justify-between bg-paper px-3 py-2 text-[0.82rem] font-medium text-snow transition-transform duration-500 ease-[var(--ease-settle)] [@media(hover:hover)]:translate-y-full [@media(hover:hover)]:group-hover:translate-y-0 [@media(hover:hover)]:group-focus-visible:translate-y-0">
                      {logo.name}
                      <span aria-hidden="true" className="text-accent">
                        ↗
                      </span>
                    </span>
                  </span>
                </button>
              </Tilt>
            </div>
          ))}
        </div>
      <Lightbox items={items} index={open} onChange={setOpen} onClose={() => setOpen(null)} tone="light" padded />
    </section>
  );
}
