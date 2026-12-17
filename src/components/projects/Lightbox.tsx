"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type PointerEvent as ReactPointerEvent } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, ArrowRight, Minus, Plus, X } from "lucide-react";
import type { ImageAsset } from "@/types";
import { isExternal } from "@/lib/pictures";
import { lockScroll } from "@/lib/scroll";

export type LightboxItem = {
  key: string;
  image: ImageAsset;
  alt: string;
  title: string;
  caption?: string;
};

const ease = [0.77, 0, 0.18, 1] as const;
const noop = () => () => {};

/**
 * Fullscreen viewer: previous/next buttons, arrow keys, Escape, swipe on touch, and
 * optional zoom (click or the +/− button; drag to pan while zoomed). Focus stays inside
 * while open and returns to the opener when closed.
 */
export function Lightbox({
  items,
  index,
  onChange,
  onClose,
  tone = "dark",
  zoomable = false,
  padded = false,
}: {
  items: LightboxItem[];
  index: number | null;
  onChange: (i: number) => void;
  onClose: () => void;
  tone?: "dark" | "light";
  zoomable?: boolean;
  /** Extra breathing room around the artwork (logos). */
  padded?: boolean;
}) {
  const open = index !== null;
  const dialog = useRef<HTMLDivElement>(null);
  const [dir, setDir] = useState(0);
  const [zoom, setZoom] = useState(false);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const isClient = useSyncExternalStore(noop, () => true, () => false);
  const drag = useRef<{ x: number; y: number; px: number; py: number; moved: boolean } | null>(null);
  const opener = useRef<Element | null>(null);

  const go = useCallback(
    (step: number) => {
      if (index === null) return;
      setDir(step);
      setZoom(false);
      setPan({ x: 0, y: 0 });
      onChange((index + step + items.length) % items.length);
    },
    [index, items.length, onChange],
  );

  const close = useCallback(() => {
    setZoom(false);
    setPan({ x: 0, y: 0 });
    onClose();
  }, [onClose]);

  useEffect(() => {
    if (!open) return;
    opener.current = document.activeElement;
    lockScroll(true);
    const t = window.setTimeout(() => dialog.current?.querySelector<HTMLElement>("[data-autofocus]")?.focus(), 50);
    return () => {
      window.clearTimeout(t);
      lockScroll(false);
      if (opener.current instanceof HTMLElement) opener.current.focus({ preventScroll: true });
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      else if (e.key === "ArrowRight") go(1);
      else if (e.key === "ArrowLeft") go(-1);
      else if (e.key === "Tab" && dialog.current) {
        const f = [...dialog.current.querySelectorAll<HTMLElement>("button:not([disabled])")];
        if (!f.length) return;
        const first = f[0];
        const last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, go, close]);

  if (!isClient) return null;
  const item = index !== null ? items[index] : null;
  const dark = tone === "dark";
  const artworkWidth = item ? `min(${padded ? "1100px, " : ""}calc(100% - var(--lightbox-controls) * 2), calc((100svh - var(--nav-h) - 5.5rem) * ${item.image.width / item.image.height}))` : "0px";

  const onPointerDown = (e: ReactPointerEvent) => {
    drag.current = { x: e.clientX, y: e.clientY, px: pan.x, py: pan.y, moved: false };
    if (zoom) setDragging(true);
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: ReactPointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (Math.abs(dx) > 6 || Math.abs(dy) > 6) d.moved = true;
    if (zoom) setPan({ x: d.px + dx, y: d.py + dy });
  };
  const onPointerUp = (e: ReactPointerEvent) => {
    const d = drag.current;
    drag.current = null;
    setDragging(false);
    if (!d) return;
    const dx = e.clientX - d.x;
    if (!zoom && d.moved && Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
    else if (zoomable && !d.moved) {
      setZoom((z) => !z);
      setPan({ x: 0, y: 0 });
    }
  };

  return createPortal(
    <AnimatePresence>
      {item && (
        <motion.div
          ref={dialog}
          role="dialog"
          aria-modal="true"
          aria-label={`${item.title} — ${index! + 1} of ${items.length}`}
          className={`fixed inset-0 z-[120] flex flex-col ${dark ? "bg-paper" : "bg-surface"} text-snow`}
          initial={{ clipPath: "inset(50% 0% 50% 0%)" }}
          animate={{ clipPath: "inset(0% 0% 0% 0%)" }}
          exit={{ clipPath: "inset(50% 0% 50% 0%)" }}
          transition={{ duration: 0.7, ease }}
          data-lenis-prevent
        >
          <div className="flex h-[var(--nav-h)] shrink-0 items-center justify-between gap-4 px-gutter">
            <p className="eyebrow tabular-nums" aria-live="polite">
              {String(index! + 1).padStart(2, "0")} / {String(items.length).padStart(2, "0")}
            </p>
            <div className="flex items-center gap-2">
              {zoomable && (
                <button
                  type="button"
                  onClick={() => {
                    setZoom((z) => !z);
                    setPan({ x: 0, y: 0 });
                  }}
                  className="flex size-11 items-center justify-center rounded-full border border-line transition-colors hover:border-accent hover:bg-accent hover:text-night"
                  aria-label={zoom ? "Zoom out" : "Zoom in"}
                  aria-pressed={zoom}
                >
                  {zoom ? <Minus className="size-4" /> : <Plus className="size-4" />}
                </button>
              )}
              <button
                type="button"
                data-autofocus
                onClick={close}
                className="flex h-11 items-center gap-2 rounded-full border border-line px-4 text-sm transition-colors hover:border-accent hover:bg-accent hover:text-night"
                aria-label="Close viewer"
                data-cursor="close"
                data-cursor-label="Close"
              >
                Close <X className="size-4" />
              </button>
            </div>
          </div>

          <div
            className={`relative min-h-0 flex-1 touch-none overflow-hidden select-none [--lightbox-controls:3.5rem] lg:[--lightbox-controls:9.5rem] ${zoom ? "cursor-grab active:cursor-grabbing" : ""}`}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={() => {
              drag.current = null;
              setDragging(false);
            }}
            data-cursor={zoomable ? "drag" : undefined}
            data-cursor-label={zoomable ? (zoom ? "Drag" : "Zoom") : undefined}
          >
            <AnimatePresence initial={false} custom={dir} mode="popLayout">
              <motion.div
                key={item.key}
                custom={dir}
                className="absolute inset-0 flex items-center justify-center py-4"
                initial={{ opacity: 0, x: dir * 80, scale: 0.96 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={{ opacity: 0, x: dir * -80, scale: 0.96 }}
                transition={{ duration: 0.6, ease }}
              >
                {/* Sized by width + aspect ratio and capped by the height available, so the
                    frame (white card for logos) always has the artwork's proportions. */}
                <div
                  className={`relative w-full ${padded ? "bg-white" : ""}`}
                  style={{
                    aspectRatio: `${item.image.width} / ${item.image.height}`,
                    maxWidth: artworkWidth,
                  }}
                >
                  <motion.div
                    className="absolute inset-0"
                    animate={{ scale: zoom ? 2 : 1, x: zoom ? pan.x : 0, y: zoom ? pan.y : 0 }}
                    transition={dragging ? { duration: 0 } : { duration: 0.5, ease }}
                  >
                    {/* Eager: a lazy image inside the opening clip-path counts as off screen.
                        One stable `sizes` (it already covers the 2x zoom) so zooming never
                        swaps the source. The blur placeholder covers the first fetch. */}
                    <Image
                      src={item.image.src}
                      unoptimized={isExternal(item.image.src)}
                      alt={item.alt}
                      fill
                      sizes="100vw"
                      quality={90}
                      loading="eager"
                      style={{ objectFit: "contain" }}
                      className={padded ? "p-[6%]" : ""}
                      draggable={false}
                      {...(item.image.blurDataURL ? { placeholder: "blur" as const, blurDataURL: item.image.blurDataURL } : {})}
                    />
                  </motion.div>
                </div>
              </motion.div>
            </AnimatePresence>
            {/* Warm the neighbours so prev/next are instant. */}
            {items.length > 1 &&
              [1, -1].map((step) => {
                const n = items[(index! + step + items.length) % items.length];
                return (
                  <Image
                    key={`warm-${step}-${n.key}`}
                    src={n.image.src}
                    unoptimized={isExternal(n.image.src)}
                    alt=""
                    aria-hidden="true"
                    fill
                    sizes="100vw"
                    quality={90}
                    loading="eager"
                    className="pointer-events-none invisible"
                  />
                );
              })}
            {items.length > 1 && (
              <div className="pointer-events-none absolute top-1/2 left-1/2 z-10 flex -translate-x-1/2 -translate-y-1/2 items-center justify-between px-2 sm:px-4" style={{ width: `calc(${artworkWidth} + var(--lightbox-controls) * 2)` }} role="group" aria-label="Gallery controls">
                {[
                  { step: -1, label: "Previous", Icon: ArrowLeft },
                  { step: 1, label: "Next", Icon: ArrowRight },
                ].map(({ step, label, Icon }) => (
                  <motion.button
                    key={label}
                    type="button"
                    onClick={() => go(step)}
                    whileTap={{ scale: 0.95 }}
                    data-cursor="link"
                    aria-label={label}
                    onPointerDown={(event) => event.stopPropagation()}
                    className={`pointer-events-auto flex size-10 items-center justify-center gap-2 rounded-full border border-accent/45 text-sm font-semibold outline-offset-2 shadow-[0_10px_34px_-14px_var(--accent-glow)] transition-colors lg:h-12 lg:w-auto lg:px-4 ${step === 1 ? "bg-accent text-night hover:bg-accent-hover" : "bg-surface text-snow hover:bg-surface-raised"}`}
                  >
                    {step < 0 && <Icon size={17} aria-hidden="true" />}
                    <span className="hidden lg:inline">{label}</span>
                    {step > 0 && <Icon size={17} aria-hidden="true" />}
                  </motion.button>
                ))}
              </div>
            )}
          </div>

          <div className="shrink-0 px-gutter pt-1 pb-[max(0.75rem,env(safe-area-inset-bottom))] text-center">
            <div className="mb-2 min-w-0" aria-live="polite">
              <p className="truncate font-display text-sm font-semibold sm:text-base">{item.title}</p>
              {item.caption && <p className="eyebrow mt-0.5 truncate text-muted">{item.caption}</p>}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
