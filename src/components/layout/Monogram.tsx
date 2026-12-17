"use client";

import { useContent } from "@/components/ContentProvider";
import { picture, isExternal } from "@/lib/pictures";
import Image from "next/image";

/** The RK. mark, or the logo chosen in the website settings. */
export function Monogram({ height }: { height: number }) {
  const content = useContent();
  const logo = picture(content, content.settings?.[0]?.logo);
  if (!logo)
    return (
      <>
        RK<span className="text-accent">.</span>
      </>
    );
  return (
    <Image
      src={logo.src}
      unoptimized={isExternal(logo.src)}
      alt=""
      width={Math.round((logo.width / logo.height) * height)}
      height={height}
      style={{ height, width: "auto", maxWidth: "9rem" }}
      className="object-contain"
    />
  );
}
