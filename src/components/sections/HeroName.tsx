"use client";

import { useContent } from "@/components/ContentProvider";

export const nameClass = "display flex flex-col items-center whitespace-nowrap md:flex-row md:gap-[0.22em]";

/** The name as two words of letters (one line from md up, two below). */
export function NameLetters() {
  const hero = useContent().hero?.[0];
  return (
    <>
      {[hero?.firstName ?? "", hero?.lastName ?? ""].filter(Boolean).map((word, w) => (
        <span key={word} className={`flex overflow-hidden py-[0.06em] [perspective:900px] ${w ? "text-accent" : ""}`}>
          {[...word.toUpperCase()].map((c, i) => (
            <span key={i} data-char className="inline-block origin-[50%_100%]">
              {c}
            </span>
          ))}
        </span>
      ))}
    </>
  );
}
