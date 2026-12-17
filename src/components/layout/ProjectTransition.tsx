"use client";

import Image, { getImageProps } from "next/image";
import { useEffect, useMemo, useRef } from "react";
import { useRouter } from "next/navigation";
import { gsap, ScrollTrigger, Flip } from "@/lib/gsap";
import { ui } from "@/lib/store";
import { getLenis, lockScroll, scrollY } from "@/lib/scroll";
import { projectList } from "@/lib/project-list";
import { useContent } from "@/components/ContentProvider";
import { coverSizes } from "@/components/projects/WorkCover";
import { tunnel as tunnelArt } from "@/lib/tunnel";
import { isExternal } from "@/lib/pictures";
import { readReturn, registerTransition, saveReturn, type OpenSource, type Point } from "@/lib/transition";

/** Visible (Next keeps earlier pages in the DOM, hidden, for back/forward). */
const shown = (el: Element | null): el is HTMLElement => !!el && el.getClientRects().length > 0;
const onScreen = (r: DOMRect) => r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;

function waitFor(selector: string, timeout = 4000) {
  return new Promise<HTMLElement | null>((resolve) => {
    const t0 = performance.now();
    const loop = () => {
      const el = [...document.querySelectorAll<HTMLElement>(selector)].find(shown) ?? null;
      if (el || performance.now() - t0 > timeout) return resolve(el);
      requestAnimationFrame(loop);
    };
    loop();
  });
}

const frames = (n: number) =>
  new Promise<void>((resolve) => {
    const step = () => (n-- <= 0 ? resolve() : requestAnimationFrame(step));
    step();
  });

function jumpTo(y: number) {
  const lenis = getLenis();
  if (lenis) {
    lenis.resize();
    lenis.scrollTo(y, { immediate: true, force: true });
  } else window.scrollTo({ top: y, behavior: "instant" as ScrollBehavior });
}

const wait = (ms: number) => new Promise<void>((resolve) => (ms > 0 ? window.setTimeout(resolve, ms) : resolve()));

/** Curve of the compositor-run moves (exit, wash): quick away, soft landing. */
const SWIFT = "cubic-bezier(0.16, 1, 0.3, 1)";

/** Project open/close, in ms. The stages overlap: about 600 in all, plus any network wait. */
const PROJECT = { press: 130, exit: 200, wash: 240, push: 50, covered: 200, land: 360, clear: 220 };

/**
 * Route transitions.
 *
 * Play → Work: the Play button compresses; the portrait comes towards the camera while
 * THINK and CREATIVELY part to the sides and the rest falls back into the depth; the
 * camera pushes in; a black circle opens from the button and the original artwork
 * streams past inside it; the works page is rendered underneath and enters (its own
 * staggered 3D reveals) as the black clears; the navigation settles back last.
 * Work → Home runs it in reverse and closes the circle back into the Play button.
 *
 * Project open/close: the chosen artwork lifts while the rest recedes and the project's
 * colour washes out from the press; the route is requested meanwhile, and the artwork
 * flies straight to the project's cover (Flip) as the text enters. Back to Works reverses
 * it onto the works page where the visitor left it. The exit and the wash run on the
 * compositor (Web Animations), so rendering the next page cannot make them stutter.
 */
export function ProjectTransition() {
  const cms = useContent();
  // Artwork that flies through the black during Home ⇄ Work.
  const tunnelPieces = useMemo(() => tunnelArt(cms), [cms]);
  const router = useRouter();
  const overlay = useRef<HTMLDivElement>(null);
  const tunnelRef = useRef<HTMLDivElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const blobRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const projects = projectList(cms);
    const getProject = (slug: string) => projects.find((p) => p.slug === slug);
    const wash = overlay.current!;
    const tunnel = tunnelRef.current!;
    const stage = layer.current!;
    const blob = blobRef.current!;
    let busy = false;

    const radius = (p: Point) => Math.hypot(Math.max(p.x, innerWidth - p.x), Math.max(p.y, innerHeight - p.y)) + 40;
    const circle = (p: Point, r: number) => `circle(${r}px at ${p.x}px ${p.y}px)`;
    const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const begin = (nav = false) => {
      busy = true;
      ui.set({ transitioning: true, cursor: { mode: "hidden" }, ...(nav ? { navHidden: true } : {}) });
      lockScroll(true);
    };

    /** A fixed copy of the artwork at `rect`. */
    const makeClone = (rect: DOMRect, from: OpenSource | undefined, fallbackSrc: string | undefined, tone: string) => {
      const box = document.createElement("div");
      box.style.cssText = `position:fixed;left:0;top:0;overflow:hidden;background:${tone};will-change:transform;`;
      if (from?.el) {
        const copy = from.el.cloneNode(true) as HTMLElement;
        copy.removeAttribute("data-project-cover");
        copy.removeAttribute("data-work-card");
        copy.style.cssText += ";position:absolute;inset:0;width:100%;height:100%;transform:none;opacity:1;";
        copy.querySelectorAll("img").forEach((img) => {
          img.loading = "eager";
          img.decoding = "sync"; // already cached: paint it with the first frame
        });
        box.appendChild(copy);
      } else if (from?.src ?? fallbackSrc) {
        const img = document.createElement("img");
        img.src = (from?.src ?? fallbackSrc)!;
        img.alt = "";
        img.style.cssText = "position:absolute;inset:0;width:100%;height:100%;object-fit:cover;";
        box.appendChild(img);
      }
      gsap.set(box, { x: rect.left, y: rect.top, width: rect.width, height: rect.height });
      stage.appendChild(box);
      return box;
    };

    /** Moves and resizes the clone onto a target element (GSAP Flip). */
    const fitTo = (clone: HTMLElement, target: HTMLElement, vars: { duration?: number; ease?: string } = {}) =>
      Flip.fit(clone, target, { duration: 0.9, ease: "cine", scale: false, ...vars }) as gsap.core.Tween;

    /** The colour opens as a circle from the press. */
    const spread = (p: Point, color: string) => {
      const r = radius(p);
      blob.style.cssText = `display:block;left:${p.x - r}px;top:${p.y - r}px;width:${r * 2}px;height:${r * 2}px;background:${color};`;
      wash.style.visibility = "visible";
      blob.animate([{ transform: "scale(0)" }, { transform: "scale(1)" }], { duration: PROJECT.wash, easing: SWIFT, fill: "both" });
    };

    /** What stays behind steps back; the returned function puts it back. */
    const recede = (els: HTMLElement[]) => {
      const moves = els.map((el) => el.animate({ opacity: 0, scale: 0.96 }, { duration: PROJECT.exit, easing: SWIFT, fill: "forwards" }));
      return () => moves.forEach((m) => m.cancel());
    };

    const finish = (cleanup?: () => void) => {
      cleanup?.();
      stage.replaceChildren();
      blob.getAnimations().forEach((a) => a.cancel());
      blob.style.cssText = "";
      gsap.set(wash, { clearProps: "all" });
      gsap.set(tunnel, { clearProps: "all" });
      gsap.set(tunnel.children, { clearProps: "all" });
      wash.style.visibility = "hidden";
      ui.set({ transitioning: false, opening: null, navHidden: false, cursor: null });
      lockScroll(false);
      busy = false;
    };

    /** The artwork stream: tiles rush out of the depth past the camera (or back into it). */
    const stream = (tl: gsap.core.Timeline, at: number, reverse = false) => {
      const tiles = [...tunnel.children] as HTMLElement[];
      tl.set(tunnel, { opacity: 1 }, at);
      tl.set(tiles, { opacity: 0, xPercent: -50, yPercent: -50 }, at);
      tiles.forEach((tile, i) => {
        const a = (i / tiles.length) * Math.PI * 2 + 0.4;
        const x = Math.cos(a) * innerWidth * (0.2 + (i % 3) * 0.06);
        const y = Math.sin(a) * innerHeight * (0.2 + ((i + 1) % 3) * 0.05);
        const far = { x: x * 0.35, y: y * 0.35, z: -2600, rotationY: -x / 40 };
        const near = { x: x * 1.6, y: y * 1.6, z: 520, rotationY: x / 60 };
        const t = at + i * 0.05;
        tl.fromTo(tile, reverse ? near : far, { ...(reverse ? far : near), duration: 1.15, ease: reverse ? "power2.in" : "power2.out", immediateRender: false }, t)
          .to(tile, { opacity: 1, duration: 0.3, ease: "none" }, t + 0.08)
          .to(tile, { opacity: 0, duration: 0.3, ease: "none" }, t + 0.8);
      });
    };

    /** The hero's layers, when the hero is on screen. */
    const heroLayers = () => {
      const hero = [...document.querySelectorAll<HTMLElement>("[data-hero]")].find(shown);
      if (!hero) return null;
      const q = (s: string) => hero.querySelector<HTMLElement>(s);
      return {
        hero,
        camera: q("[data-hero-camera]"),
        portrait: q("[data-hero-portrait]"),
        think: q("[data-think]"),
        creatively: q("[data-creatively]"),
        play: q("[data-hero-play]"),
        support: q("[data-hero-support]"),
        lights: q("[data-hero-lights]"),
      };
    };
    type Layers = NonNullable<ReturnType<typeof heroLayers>>;
    const heroAway = { portrait: { z: 420, scale: 1.2, opacity: 0, filter: "blur(10px)" }, think: { xPercent: -72, opacity: 0, filter: "blur(8px)" }, creatively: { xPercent: 72, opacity: 0, filter: "blur(8px)" }, back: { z: -520, opacity: 0 }, camera: { scale: 1.14 }, lights: { scale: 1.4, opacity: 0.35 } };
    const clearHero = (h: Layers) =>
      gsap.set([h.camera, h.portrait, h.think, h.creatively, h.play, h.support, h.lights].filter(Boolean), { clearProps: "transform,opacity,filter" });

    // ───────────── Home → Work ─────────────
    async function openWork(from?: { point?: Point }) {
      if (busy) return;
      begin(true);
      const reduce = reduced();
      const point = from?.point ?? { x: innerWidth / 2, y: innerHeight / 2 };
      const h = heroLayers();
      const heroVisible = !!h && h.hero.getBoundingClientRect().bottom > innerHeight * 0.35;

      wash.style.background = "#111418";
      wash.style.visibility = "visible";
      const tl = gsap.timeline({ defaults: { ease: "cine" } });
      if (reduce) {
        tl.fromTo(wash, { opacity: 0 }, { opacity: 1, duration: 0.35, ease: "none" });
      } else {
        if (h && heroVisible) {
          const p3 = { transformPerspective: 1100 };
          tl.to(h.play, { scale: 0.86, duration: 0.16, ease: "power2.out" }, 0)
            .to(h.camera, { ...heroAway.camera, duration: 1.5 }, 0.05)
            .to(h.portrait, { z: heroAway.portrait.z, scale: heroAway.portrait.scale, ...p3, duration: 1.35 }, 0.1)
            .to(h.portrait, { opacity: 0, filter: heroAway.portrait.filter, duration: 0.5, ease: "power1.in" }, 0.75)
            .to(h.think, { ...heroAway.think, duration: 1.2 }, 0.12)
            .to(h.creatively, { ...heroAway.creatively, duration: 1.2 }, 0.12)
            .to([h.support, h.play], { ...heroAway.back, ...p3, duration: 0.95, stagger: 0.05 }, 0.18)
            .to(h.lights, { ...heroAway.lights, duration: 1.3 }, 0.1);
        }
        tl.fromTo(wash, { clipPath: circle(point, 0) }, { clipPath: circle(point, radius(point)), duration: 1.15 }, h && heroVisible ? 0.5 : 0);
        stream(tl, h && heroVisible ? 0.55 : 0.05);
      }
      // move on once the circle has closed over the page (the stream keeps flowing)
      await new Promise<void>((resolve) => tl.call(resolve, [], reduce ? 0.36 : heroVisible ? 1.55 : 1.15));

      router.push("/work", { scroll: false });
      await waitFor("[data-works-page]");
      if (h) clearHero(h);
      jumpTo(0);
      await frames(2);
      ScrollTrigger.refresh();
      await tl;

      const end = gsap.timeline({ defaults: { ease: "cine" } });
      end.add(() => ui.set({ transitioning: false }), 0);
      if (reduce) end.to(wash, { opacity: 0, duration: 0.35, ease: "none" });
      else end.to(wash, { clipPath: circle({ x: innerWidth / 2, y: innerHeight * 0.4 }, 0), duration: 1.1 }, 0).to(wash, { opacity: 0, duration: 0.3, ease: "none" }, 0.8);
      end.add(() => ui.set({ navHidden: false }), reduce ? 0 : 0.7);
      await end;
      finish();
    }

    // ───────────── Work → Home ─────────────
    async function closeWork(from?: { point?: Point; hash?: string }) {
      if (busy) return;
      begin(true);
      const reduce = reduced();
      const point = from?.point ?? { x: innerWidth / 2, y: innerHeight / 2 };
      const page = [...document.querySelectorAll<HTMLElement>("[data-works-page]")].find(shown);
      const items = page ? [...page.querySelectorAll<HTMLElement>("[data-works-intro], [data-work-item]")].filter((el) => onScreen(el.getBoundingClientRect())) : [];

      wash.style.background = "#111418";
      wash.style.visibility = "visible";
      const tl = gsap.timeline({ defaults: { ease: "cine" } });
      if (reduce) tl.fromTo(wash, { opacity: 0 }, { opacity: 1, duration: 0.35, ease: "none" });
      else {
        tl.to(items, { z: -420, opacity: 0, transformPerspective: 1000, duration: 0.85, stagger: 0.05 }, 0)
          .fromTo(wash, { clipPath: circle(point, 0) }, { clipPath: circle(point, radius(point)), duration: 1.05 }, 0.1);
        stream(tl, 0.2, true);
      }
      await new Promise<void>((resolve) => tl.call(resolve, [], reduce ? 0.36 : 1.2));

      router.push(from?.hash ? `/home#${from.hash}` : "/home", { scroll: false });
      const hero = await waitFor("[data-portfolio-home]");
      gsap.set(items, { clearProps: "transform,opacity" });
      const section = from?.hash ? hero?.querySelector<HTMLElement>(`#${CSS.escape(from.hash)}`) : null;
      const margin = section ? parseFloat(getComputedStyle(section).scrollMarginTop) || 0 : 0;
      jumpTo(section ? section.getBoundingClientRect().top + scrollY() - margin : 0);
      await frames(2);
      ScrollTrigger.refresh();
      await tl;

      const h = hero && !section ? heroLayers() : null;
      const end = gsap.timeline({ defaults: { ease: "cine" } });
      end.add(() => ui.set({ transitioning: false }), 0.5);
      if (reduce || !h) {
        end.to(wash, { opacity: 0, duration: reduce ? 0.35 : 0.6, ease: "none" }, 0);
      } else {
        // the black closes back into the Play button while the hero reassembles
        const r = h.play?.getBoundingClientRect();
        const target = r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : { x: innerWidth / 2, y: innerHeight * 0.7 };
        const p3 = { transformPerspective: 1100 };
        gsap.set(h.camera, heroAway.camera);
        gsap.set(h.portrait, { ...heroAway.portrait, ...p3 });
        gsap.set(h.think, heroAway.think);
        gsap.set(h.creatively, heroAway.creatively);
        gsap.set([h.support, h.play], { ...heroAway.back, ...p3 });
        gsap.set(h.lights, heroAway.lights);
        end.fromTo(wash, { clipPath: circle(target, radius(target)) }, { clipPath: circle(target, 0), duration: 1.15 }, 0)
          .to(h.camera, { scale: 1, duration: 1.6 }, 0.1)
          .to(h.portrait, { z: 0, scale: 1, opacity: 1, filter: "blur(0px)", duration: 1.5, ease: "expo.out" }, 0.25)
          .to([h.think, h.creatively], { xPercent: 0, opacity: 1, filter: "blur(0px)", duration: 1.4, stagger: 0.06 }, 0.15)
          .to(h.lights, { scale: 1, opacity: 1, duration: 1.5 }, 0.2)
          .to([h.play, h.support], { z: 0, opacity: 1, duration: 1.1, stagger: 0.08, ease: "settle" }, 0.7);
      }
      end.add(() => ui.set({ navHidden: false }), reduce ? 0 : 0.9);
      await end;
      finish(() => h && clearHero(h));
    }

    // ───────────── Works → project ─────────────
    async function open(slug: string, from?: OpenSource) {
      const project = getProject(slug);
      if (!project || busy) return;
      const t0 = performance.now();
      const reduce = reduced();
      const el = from?.el ?? null;
      const rect = el?.getBoundingClientRect() ?? from?.rect;
      const point = from?.point ?? (rect ? { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 } : { x: innerWidth / 2, y: innerHeight / 2 });

      const rails: Record<string, number> = {};
      document.querySelectorAll<HTMLElement>("[data-rail]").forEach((r) => {
        if (r.dataset.rail && shown(r)) rails[r.dataset.rail] = r.scrollLeft;
      });
      // Only the works page is a place to come back to (from "Next project", keep it).
      if (window.location.pathname === "/work") saveReturn({ slug, y: scrollY(), rails });

      // The press answers on the next frame: the artwork lifts, the rest steps back and
      // the colour opens. The route is requested while that plays, never after it.
      const siblings = [...document.querySelectorAll<HTMLElement>("[data-work-item]")].filter((s) => shown(s) && !s.contains(el) && onScreen(s.getBoundingClientRect()));
      const clone = rect && !reduce ? makeClone(rect, from, project.cover?.src, project.coverTone) : null;
      let restore = () => {};
      if (reduce) {
        wash.style.background = project.color;
        wash.style.visibility = "visible";
        wash.animate({ opacity: [0, 1] }, { duration: PROJECT.press });
      } else {
        if (el) gsap.set(el, { opacity: 0 });
        restore = recede(siblings);
        spread(point, project.color);
        if (clone) gsap.to(clone, { scale: 1.03, duration: PROJECT.press / 1000, ease: "power2.out" });
      }
      begin();
      ui.set({ opening: slug });

      await wait(PROJECT.push);
      router.push(project.href, { scroll: false });
      const page = await waitFor(`[data-project-page="${slug}"]`, 8000);
      jumpTo(0);
      // Reset what the exit changed (that page is kept, hidden, for "back").
      restore();
      if (el) gsap.set(el, { clearProps: "opacity" });
      const cover = page?.querySelector<HTMLElement>(`[data-project-cover="${slug}"]`) ?? null;
      if (cover && clone) gsap.set(cover, { opacity: 0 });
      await wait(PROJECT.covered - (performance.now() - t0));
      if (clone) {
        // take the lift into the box itself, so the flight starts exactly where it is
        const r = clone.getBoundingClientRect();
        gsap.killTweensOf(clone);
        gsap.set(clone, { x: r.left, y: r.top, width: r.width, height: r.height, scale: 1 });
      }

      // The artwork flies to its place, the colour clears and the text enters, together.
      const end = gsap.timeline();
      end.add(() => ui.set({ transitioning: false }), 0);
      end.to(wash, { opacity: 0, duration: PROJECT.clear / 1000, ease: "none" }, 0);
      if (clone && cover) {
        const art = clone.querySelector("[data-chapter-art]");
        end.add(fitTo(clone, cover, { duration: PROJECT.land / 1000, ease: "power3.out" }), 0);
        end.to(clone, { borderRadius: getComputedStyle(cover).borderRadius, duration: PROJECT.land / 1000, ease: "power3.out" }, 0);
        if (art) end.to(art, { scale: 1, yPercent: 0, duration: PROJECT.land / 1000, ease: "power3.out" }, 0);
      } else if (clone) end.to(clone, { opacity: 0, duration: PROJECT.clear / 1000, ease: "none" }, 0);
      await end;
      if (clone && cover) settleOn(clone, cover);
      finish();
    }

    /**
     * The landed artwork stays on the cover until the cover's own, sharper file is ready:
     * a slow connection never shows an empty frame, and nothing has to wait for it.
     */
    function settleOn(clone: HTMLElement, cover: HTMLElement) {
      gsap.killTweensOf(clone);
      clone.style.cssText = "position:absolute;inset:0;overflow:hidden;";
      cover.appendChild(clone);
      gsap.set(cover, { clearProps: "opacity" });
      const pending = [...cover.querySelectorAll("img")].filter((img) => !clone.contains(img) && !img.complete);
      const ready = pending.map((img) => new Promise((resolve) => ["load", "error"].forEach((type) => img.addEventListener(type, resolve, { once: true }))));
      void Promise.all(ready).then(() => {
        const fade = clone.animate({ opacity: 0 }, { duration: 180, fill: "forwards" });
        fade.onfinish = fade.oncancel = () => clone.remove();
      });
    }

    // ───────────── Project → works ─────────────
    async function close(from?: { point?: Point }) {
      if (busy) return;
      const t0 = performance.now();
      const reduce = reduced();
      const back = readReturn();
      const point = from?.point ?? { x: innerWidth / 2, y: innerHeight / 2 };
      const coverEl = [...document.querySelectorAll<HTMLElement>("[data-project-cover]")].find(shown) ?? null;
      const slug = [...document.querySelectorAll<HTMLElement>("[data-project-page]")].find(shown)?.dataset.projectPage;
      const coverRect = coverEl?.getBoundingClientRect();
      const coverVisible = !!coverRect && onScreen(coverRect);
      const ret = back && back.slug === slug ? back : null;

      const clone = coverEl && coverVisible && !reduce ? makeClone(coverRect!, { el: coverEl }, undefined, "transparent") : null;
      if (reduce) {
        wash.style.background = "#111418";
        wash.style.visibility = "visible";
        wash.animate({ opacity: [0, 1] }, { duration: PROJECT.press });
      } else spread(point, "#111418");
      begin();

      await wait(PROJECT.push);
      router.push("/work", { scroll: false });
      await waitFor("[data-works-page]", 8000);
      if (ret) {
        Object.entries(ret.rails).forEach(([id, left]) => {
          const rail = [...document.querySelectorAll<HTMLElement>(`[data-rail="${id}"]`)].find(shown);
          if (rail) rail.scrollLeft = left;
        });
        jumpTo(ret.y);
      } else {
        const chapter = slug ? document.getElementById(`chapter-${slug}`) : null;
        jumpTo(chapter ? chapter.getBoundingClientRect().top + scrollY() : 0);
      }
      // The chapters are scrubbed by the scroll: measure them where the page now stands.
      await frames(1);
      ScrollTrigger.refresh();
      await wait(PROJECT.covered - (performance.now() - t0));

      const key = ret?.slug ?? slug;
      const card = key
        ? ([...document.querySelectorAll<HTMLElement>(`[data-work-card="${key}"]`)].find((c) => shown(c) && onScreen(c.getBoundingClientRect())) ?? null)
        : null;
      const end = gsap.timeline();
      end.to(wash, { opacity: 0, duration: PROJECT.clear / 1000, ease: "none" }, 0);
      if (clone && card) {
        gsap.set(card, { opacity: 0 });
        end.add(fitTo(clone, card, { duration: PROJECT.land / 1000, ease: "power3.out" }), 0).set(card, { clearProps: "opacity" }).to(clone, { opacity: 0, duration: 0.15, ease: "none" });
      } else if (clone) end.to(clone, { opacity: 0, duration: PROJECT.clear / 1000, ease: "none" }, 0);
      await end;
      finish(() => card && gsap.set(card, { clearProps: "opacity" }));
    }

    // ───────────── Ready before the press ─────────────
    /** Pointing at (or focusing, or touching) a project link fetches its route and cover. */
    const warmed = new Set<string>();
    const warm = (e: Event) => {
      const href = e.target instanceof Element ? e.target.closest("a[href^='/work/']")?.getAttribute("href") : null;
      if (!href || warmed.has(href)) return;
      warmed.add(href);
      router.prefetch(href);
      const project = getProject(href.split("/").pop()!);
      if (!project?.cover || project.mosaic) return;
      const { props } = getImageProps({ unoptimized:project.cover.src.startsWith("https:"),src: project.cover.src, alt: "", fill: true, sizes: coverSizes(project) });
      const img = document.createElement("img");
      img.sizes = props.sizes ?? "";
      img.srcset = props.srcSet ?? "";
      img.src = props.src;
    };
    const intents = ["pointerover", "focusin", "touchstart"] as const;
    intents.forEach((type) => document.addEventListener(type, warm, { passive: true }));

    registerTransition({ open, close, openWork, closeWork, busy: () => busy });
    return () => {
      intents.forEach((type) => document.removeEventListener(type, warm));
      registerTransition(null);
    };
  }, [router, cms]);

  return (
    <>
      <div ref={overlay} aria-hidden="true" className="invisible fixed inset-0 z-[130] overflow-hidden">
        <div ref={tunnelRef} className="absolute inset-0 opacity-0 [perspective:900px]">
          {tunnelPieces.map((p) => (
            <div
              key={p.image.src}
              className="absolute top-1/2 left-1/2 w-[clamp(140px,16vw,240px)] overflow-hidden rounded-[4px] opacity-0 shadow-[0_30px_60px_-20px_rgb(0_0_0/0.9)]"
              style={{ aspectRatio: `${p.image.width} / ${p.image.height}`, background: p.white ? "#fff" : "#1c2127" }}
            >
              <Image src={p.image.src} unoptimized={isExternal(p.image.src)} alt="" fill sizes="240px" fetchPriority="low" className={p.white ? "object-contain p-[8%]" : "object-cover"} />
            </div>
          ))}
        </div>
        <div ref={blobRef} className="absolute hidden rounded-full will-change-transform" />
      </div>
      <div ref={layer} aria-hidden="true" className="pointer-events-none fixed inset-0 z-[131]" />
    </>
  );
}
