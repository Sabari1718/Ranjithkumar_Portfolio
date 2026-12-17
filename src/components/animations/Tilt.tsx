"use client";

import { useRef, type ReactNode } from "react";
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "motion/react";

/**
 * Perspective tilt that follows the pointer, with an optional specular glare.
 * Children can use the CSS variables --tilt-x / --tilt-y (-1..1) for layered depth.
 */
export function Tilt({
  children,
  max = 8,
  className = "",
  glare = false,
}: {
  children: ReactNode;
  max?: number;
  className?: string;
  glare?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const spring = { stiffness: 160, damping: 18, mass: 0.5 };
  const rx = useSpring(useTransform(py, [-1, 1], [max, -max]), spring);
  const ry = useSpring(useTransform(px, [-1, 1], [-max, max]), spring);
  const gx = useTransform(px, [-1, 1], ["0%", "100%"]);
  const gy = useTransform(py, [-1, 1], ["0%", "100%"]);
  const glareBg = useTransform(
    [gx, gy],
    ([x, y]) => `radial-gradient(circle at ${x} ${y}, rgb(255 255 255 / 0.35), transparent 55%)`,
  );

  return (
    <div className={`[perspective:1100px] ${className}`}>
      <motion.div
        ref={ref}
        className="relative h-full w-full [transform-style:preserve-3d]"
        style={{ rotateX: reduce ? 0 : rx, rotateY: reduce ? 0 : ry }}
        onPointerMove={(e) => {
          if (reduce || e.pointerType !== "mouse" || !ref.current) return;
          const r = ref.current.getBoundingClientRect();
          const x = ((e.clientX - r.left) / r.width) * 2 - 1;
          const y = ((e.clientY - r.top) / r.height) * 2 - 1;
          px.set(x);
          py.set(y);
          ref.current.style.setProperty("--tilt-x", x.toFixed(3));
          ref.current.style.setProperty("--tilt-y", y.toFixed(3));
        }}
        onPointerLeave={() => {
          px.set(0);
          py.set(0);
          ref.current?.style.setProperty("--tilt-x", "0");
          ref.current?.style.setProperty("--tilt-y", "0");
        }}
      >
        {children}
        {glare && (
          <motion.span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-0 mix-blend-soft-light transition-opacity duration-500 [.group:hover_&]:opacity-100"
            style={{ background: glareBg }}
          />
        )}
      </motion.div>
    </div>
  );
}
