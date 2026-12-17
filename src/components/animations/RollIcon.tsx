import type { LucideIcon } from "lucide-react";

const moves = {
  "up-right": ["group-hover/roll:translate-x-full group-hover/roll:-translate-y-full", "-left-full top-full group-hover/roll:translate-x-full group-hover/roll:-translate-y-full"],
  up: ["group-hover/roll:-translate-y-full", "left-0 top-full group-hover/roll:-translate-y-full"],
  down: ["group-hover/roll:translate-y-full", "left-0 -top-full group-hover/roll:translate-y-full"],
} as const;

/**
 * An icon that leaves in its own direction while a copy follows it in, when the closest
 * ancestor marked "group/roll" is hovered.
 */
export function RollIcon({ icon: Icon, to = "up-right", size = 16 }: { icon: LucideIcon; to?: keyof typeof moves; size?: number }) {
  const base = "size-full transition-[translate] duration-[350ms] ease-[var(--ease-settle)] motion-reduce:transition-none";
  return (
    <span aria-hidden="true" className="relative block shrink-0 overflow-hidden" style={{ width: size, height: size }}>
      <Icon className={`${base} ${moves[to][0]}`} />
      <Icon className={`absolute ${base} ${moves[to][1]}`} />
    </span>
  );
}
