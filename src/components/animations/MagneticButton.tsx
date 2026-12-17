"use client";

import type { ReactNode } from "react";
import { ArrowDownRight, ArrowUpRight, ArrowRight } from "lucide-react";
import { NavLink } from "@/components/layout/NavLink";
import { Magnetic } from "./Magnetic";

const icons = { "up-right": ArrowUpRight, "down-right": ArrowDownRight, right: ArrowRight };

type Common = {
  children: ReactNode;
  icon?: keyof typeof icons;
  tone?: "ink" | "paper" | "outline" | "night";
  className?: string;
};

type Props = Common &
  (
    | { href: string; external?: boolean; onClick?: never }
    | { href?: never; external?: never; onClick: () => void }
  );

/**
 * The site's call to action: a lime block with a fill that sweeps in on hover,
 * an arrow that rolls through, and a magnetic pull towards the pointer.
 */
export function MagneticButton({ children, icon = "up-right", tone = "ink", className = "", ...rest }: Props) {
  const Icon = icons[icon];
  const tones = {
    // the lime button; a white fill sweeps in on hover
    ink: "bg-accent text-night [--sweep:var(--color-snow)]",
    paper: "bg-snow text-night [--sweep:var(--color-accent)]",
    // for light backgrounds (the lime contact screen)
    night: "bg-paper text-snow hover:text-night focus-visible:text-night [--sweep:var(--color-snow)]",
    outline: "border border-current text-current hover:border-accent hover:text-night focus-visible:text-night [--sweep:var(--color-accent)]",
  };
  const body = (
    <>
      <span
        aria-hidden="true"
        className="absolute inset-0 origin-bottom scale-y-0 bg-[var(--sweep)] transition-transform duration-500 ease-[var(--ease-cine)] group-hover:scale-y-100 group-focus-visible:scale-y-100"
      />
      <span className="relative">{children}</span>
      <span className="relative block size-[1.1em] overflow-hidden" aria-hidden="true">
        <Icon className="size-full transition-transform duration-500 ease-[var(--ease-settle)] group-hover:translate-x-full group-hover:-translate-y-full" strokeWidth={1.75} />
        <Icon
          className="absolute -bottom-full -left-full size-full transition-transform duration-500 ease-[var(--ease-settle)] group-hover:translate-x-full group-hover:-translate-y-full"
          strokeWidth={1.75}
        />
      </span>
    </>
  );
  const cls = `group relative inline-flex h-14 items-center gap-4 overflow-hidden rounded-full px-7 text-[0.92rem] font-medium transition-colors duration-500 ${tones[tone]} ${className}`;

  let el: ReactNode;
  if (rest.href !== undefined) {
    el = rest.external ? (
      <a href={rest.href} className={cls} data-cursor="hover" {...(rest.href.startsWith("mailto:") ? {} : { target: "_blank", rel: "noreferrer" })}>
        {body}
      </a>
    ) : (
      <NavLink href={rest.href} className={cls} data-cursor="hover">
        {body}
      </NavLink>
    );
  } else {
    el = (
      <button type="button" onClick={rest.onClick} className={cls} data-cursor="hover">
        {body}
      </button>
    );
  }
  return <Magnetic strength={0.3}>{el}</Magnetic>;
}
