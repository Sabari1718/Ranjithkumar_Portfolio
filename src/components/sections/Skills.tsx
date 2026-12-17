"use client";

import Image from "next/image";
import { useRef } from "react";

import { gsap, useGSAP, MQ } from "@/lib/gsap";
import { SplitReveal } from "@/components/animations/SplitReveal";
import { useContent } from "@/components/ContentProvider";
import { cmsIcons } from "@/lib/cms-icons";
import type { Values } from "@/lib/content-fields";
import { picture, isExternal } from "@/lib/pictures";

/** Skills and software tools, in the same hairline and pill language as the services. */
export function Skills() {
  const content = useContent();
  const labels = content.labels?.[0] ?? {};
  const tools = content.tools ?? [];
  const groups = new Map<string, Values[]>();
  for (const skill of content.skills ?? []) groups.set(skill.category, [...(groups.get(skill.category) ?? []), skill]);
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MQ.motion, () => {
        gsap.utils.toArray<HTMLElement>("[data-skill-group]", root.current).forEach((group) => {
          gsap.from(group.querySelectorAll("[data-skill]"), {
            y: 24,
            opacity: 0,
            duration: 0.8,
            stagger: 0.05,
            clearProps: "transform,opacity",
            scrollTrigger: { trigger: group, start: "top 82%", toggleActions: "play none none none" },
          });
        });
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <section ref={root} id="skills" aria-labelledby="skills-title" className="scroll-mt-[var(--nav-h)] border-t border-line px-gutter py-[clamp(4rem,9vw,8rem)]">
      <div className="mx-auto grid max-w-[90rem] gap-x-[5vw] gap-y-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <SplitReveal as="h2" id="skills-title" by="chars" className="portfolio-heading text-[clamp(2.4rem,5vw,5rem)] text-snow">
          {groups.size > 0 ? labels.skillsTitle : labels.toolsTitle}
        </SplitReveal>
        <div className="space-y-12 lg:pt-3">
          {[...groups].map(([category, skills]) => (
            <div key={category} data-skill-group>
              <h3 data-skill className="font-display text-[clamp(1.2rem,1.8vw,1.6rem)] leading-tight font-semibold tracking-[-0.03em] text-snow">
                {category}
              </h3>
              <ul className="mt-5 flex flex-wrap gap-2.5">
                {skills.map((skill, i) => (
                  <li key={`${skill.name}-${i}`} data-skill>
                    <span className={`flex items-center gap-2.5 border border-snow/20 px-4 py-2 text-sm text-snow/85 transition-colors duration-500 hover:border-accent hover:text-accent ${skill.description ? "max-w-[20rem] rounded-2xl" : "rounded-full"}`}>
                      <Mark image={skill.image} icon={skill.icon} size={18} />
                      <span>
                        {skill.name}
                        {skill.description && <span className="mt-0.5 block text-xs leading-relaxed text-muted">{skill.description}</span>}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          {tools.length > 0 && <div data-skill-group>
            <h3 data-skill className="font-display text-[clamp(1.2rem,1.8vw,1.6rem)] leading-tight font-semibold tracking-[-0.03em] text-snow">
              {labels.toolsTitle}
            </h3>
            <ul className="mt-5 grid gap-x-10 border-t border-line sm:grid-cols-2">
              {tools.map((tool, i) => (
                <li key={`${tool.name}-${i}`} data-skill className="group flex items-center gap-4 border-b border-line py-4">
                  <span
                    aria-hidden="true"
                    className="grid size-11 shrink-0 place-items-center rounded-[10px] bg-surface font-display text-base font-semibold text-accent transition-[background-color,color,rotate] duration-500 ease-[var(--ease-settle)] group-hover:-rotate-6 group-hover:bg-accent group-hover:text-night"
                  >
                    {tool.image || tool.icon ? <Mark image={tool.image} icon={tool.icon} size={22} /> : tool.mark || tool.name.slice(0, 2)}
                  </span>
                  <span className="text-[0.95rem] font-medium text-snow/90">
                    {tool.name}
                    {(tool.category || tool.description) && <span className="mt-0.5 block text-xs font-normal text-muted">{[tool.category, tool.description].filter(Boolean).join(" · ")}</span>}
                  </span>
                </li>
              ))}
            </ul>
          </div>}
        </div>
      </div>
    </section>
  );
}

/** The custom image of a skill or tool, or its icon. */
function Mark({ image, icon, size }: { image?: string; icon?: string; size: number }) {
  const custom = picture(useContent(), image);
  if (custom) return <Image src={custom.src} unoptimized={isExternal(custom.src)} alt="" width={size * 2} height={size * 2} style={{ width: size, height: size }} className="shrink-0 object-contain" />;
  const Icon = icon ? cmsIcons[icon] : undefined;
  return Icon ? <Icon size={size} strokeWidth={1.75} aria-hidden="true" className="shrink-0 text-accent transition-colors group-hover:text-inherit" /> : null;
}
