"use client";

import { startTransition, useEffect, useState, type ReactNode } from "react";
import { queueRefresh } from "@/lib/gsap";
import { ui } from "@/lib/store";

/**
 * Everything below a project's opening. It is in the HTML and renders with the page as
 * usual; only while the opening transition runs does it wait, and then mounts right after
 * it in `step` order, so measuring the text and galleries further down never holds up the
 * artwork and the title. Scrolling brings it in at once.
 */
export function Deferred({ step = 0, children }: { step?: number; children: ReactNode }) {
  const [ready, setReady] = useState(() => !ui.get().transitioning);

  useEffect(() => {
    if (ready) return;
    let timer = 0;
    const show = () => startTransition(() => setReady(true));
    const arm = () => {
      if (!ui.get().transitioning && !timer) timer = window.setTimeout(show, 520 + step * 180);
    };
    const now = () => !ui.get().transitioning && show();
    const inputs = ["wheel", "touchmove", "keydown"] as const;
    inputs.forEach((type) => window.addEventListener(type, now, { passive: true }));
    const unsub = ui.subscribe(arm);
    arm();
    return () => {
      unsub();
      window.clearTimeout(timer);
      inputs.forEach((type) => window.removeEventListener(type, now));
    };
  }, [ready, step]);

  useEffect(() => {
    if (ready) queueRefresh();
  }, [ready]);

  // Holds the footer off the first screen until the content is in.
  return ready ? children : <div aria-hidden="true" className="min-h-svh" />;
}
