"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useReducedMotion } from "@/hooks";

const states = {
  idle: { icon: Copy, label: "Copy", status: "" },
  copied: { icon: Check, label: "Copied", status: "Email copied" },
  failed: { icon: X, label: "Not copied", status: "Copy unavailable" },
};

/**
 * Copies the address, confirms it on the button itself, then returns to rest.
 * Icon only on small laptops, where the panel is narrow.
 */
export function CopyEmail({ email, className = "" }: { email: string; className?: string }) {
  const [state, setState] = useState<keyof typeof states>("idle");
  const timer = useRef(0);
  const reduce = useReducedMotion();
  const { icon: Icon, label, status } = states[state];

  useEffect(() => () => clearTimeout(timer.current), []);

  async function copy() {
    let next: keyof typeof states = "copied";
    try {
      await navigator.clipboard.writeText(email);
    } catch {
      next = "failed";
    }
    setState(next);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setState("idle"), 2000);
  }

  return (
    <>
      <motion.button
        type="button"
        onClick={copy}
        aria-label="Copy email address"
        whileTap={reduce ? undefined : { scale: 0.94 }}
        transition={{ type: "spring", stiffness: 500, damping: 24 }}
        className={`relative inline-flex h-10 w-[6.75rem] shrink-0 items-center justify-center rounded-full border text-[0.8rem] font-medium transition-colors duration-300 sm:h-9 lg:max-xl:w-9 ${
          state === "copied" ? "border-accent text-accent" : "border-snow/15 text-snow/80 hover:border-accent/60 hover:text-accent"
        } ${className}`}
      >
        {state === "copied" && !reduce && (
          <motion.span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-full border border-accent"
            initial={{ scaleX: 1, scaleY: 1, opacity: 0.7 }}
            animate={{ scaleX: 1.16, scaleY: 1.45, opacity: 0 }}
            transition={{ duration: 0.5, ease: "easeOut" }}
          />
        )}
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={state}
            className="flex items-center gap-1.5"
            initial={reduce ? false : { y: 8, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={reduce ? undefined : { y: -8, opacity: 0 }}
            transition={{ duration: 0.14 }}
          >
            <Icon size={13} aria-hidden="true" /> <span className="lg:max-xl:hidden">{label}</span>
          </motion.span>
        </AnimatePresence>
      </motion.button>
      <span role="status" className="sr-only">
        {status}
      </span>
    </>
  );
}
