"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState, type RefObject } from "react";
import { ui, useStore } from "@/lib/store";
import { useInView, useReducedMotion, useWebGL } from "@/hooks";
import type { Pointer } from "./HeroAtmosphereScene";

const Scene = dynamic(() => import("./HeroAtmosphereScene"), { ssr: false });

/**
 * The light behind the hero. A still CSS light is the first paint and the fallback
 * (reduced motion, no WebGL); the WebGL scene loads once the intro is over, fades in
 * over it, and renders only while the hero is on screen.
 */
export function HeroAtmosphere({ pointer }: { pointer: RefObject<Pointer> }) {
  const root = useRef<HTMLDivElement>(null);
  const introDone = useStore(ui, (s) => s.introDone, false);
  const reduce = useReducedMotion();
  const webgl = useWebGL();
  const inView = useInView(root);
  const [tier, setTier] = useState<"high" | "low" | null>(null);
  const [ready, setReady] = useState(false);

  // Next keeps earlier pages in the DOM, hidden; their effects are cleaned up, so the
  // scene (and its GPU context) goes with them and is rebuilt on return.
  useEffect(() => {
    if (!introDone || reduce || !webgl) return;
    const id = window.setTimeout(() => {
      const light = window.matchMedia("(pointer: coarse), (max-width: 767px)").matches || navigator.hardwareConcurrency <= 4;
      setTier(light ? "low" : "high");
    }, 250);
    return () => {
      window.clearTimeout(id);
      setTier(null);
      setReady(false);
    };
  }, [introDone, reduce, webgl]);

  return (
    <div ref={root} aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_60%_55%_at_50%_42%,var(--color-surface),transparent_75%)]">
      {tier && (
        <div className={`absolute inset-0 transition-opacity duration-[1400ms] ${ready ? "opacity-100" : "opacity-0"}`}>
          <Scene pointer={pointer} high={tier === "high"} active={inView} onReady={() => setReady(true)} />
        </div>
      )}
    </div>
  );
}
