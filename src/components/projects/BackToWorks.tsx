"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Magnetic } from "@/components/animations/Magnetic";
import { closeProject } from "@/lib/transition";

/**
 * "Back to Works": reverses the opening transition and returns to the works page where
 * the visitor left it. A real link to /work underneath (works without JS, new tabs).
 */
export function BackToWorks() {
  return (
    <Magnetic strength={0.4}>
      <Link
        href="/work"
        data-cursor="hover"
        onClick={(e) => {
          if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
          if (closeProject({ point: { x: e.clientX || innerWidth / 2, y: e.clientY || innerHeight / 2 } })) e.preventDefault();
        }}
        className="group relative -ml-1 flex h-11 items-center gap-3 overflow-hidden rounded-full border border-current/25 pr-5 pl-1.5 text-[0.85rem] font-medium transition-colors duration-500 hover:border-current"
      >
        <span className="relative flex size-8 items-center justify-center overflow-hidden rounded-full bg-current/10 transition-transform duration-500 ease-[var(--ease-settle)] group-hover:scale-110">
          <ArrowLeft className="size-4 transition-transform duration-500 ease-[var(--ease-settle)] group-hover:-translate-x-8" strokeWidth={1.75} />
          <ArrowLeft className="absolute size-4 translate-x-8 transition-transform duration-500 ease-[var(--ease-settle)] group-hover:translate-x-0" strokeWidth={1.75} />
        </span>
        <span className="relative block overflow-hidden">
          <span className="block transition-transform duration-500 ease-[var(--ease-settle)] group-hover:-translate-y-full">Back to Works</span>
          <span aria-hidden="true" className="absolute inset-0 block translate-y-full transition-transform duration-500 ease-[var(--ease-settle)] group-hover:translate-y-0">
            Back to Works
          </span>
        </span>
      </Link>
    </Magnetic>
  );
}
