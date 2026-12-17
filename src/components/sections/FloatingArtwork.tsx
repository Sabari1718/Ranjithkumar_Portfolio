"use client";

import Image from "next/image";
import type { ImageAsset } from "@/types";
import { aspect } from "@/lib/images";
import { isExternal } from "@/lib/pictures";

/** Places around the name, clear of the portrait and the text at the bottom. */
const spots = [
  "right-[5%] top-[16%] w-[clamp(5rem,11vw,11rem)] rotate-6",
  "left-[38%] top-[58%] w-[clamp(4.5rem,9vw,9rem)] -rotate-6",
  "left-[3%] top-[13%] w-[clamp(4rem,8vw,8rem)] -rotate-12",
  "right-[26%] top-[11%] w-[clamp(4rem,7vw,7rem)] rotate-3",
  "right-[3%] bottom-[24%] w-[clamp(4.5rem,9vw,9rem)] -rotate-3",
  "left-[2%] bottom-[12%] w-[clamp(4rem,8vw,8rem)] rotate-6",
];

/** The pieces chosen in the admin, drifting behind the name. */
export function FloatingArtwork({ images }: { images: ImageAsset[] }) {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 opacity-55">
      {images.slice(0, spots.length).map((image, i) => (
        <div key={`${image.src}-${i}`} className={`absolute ${spots[i]}`}>
          <div className="portrait-float relative overflow-hidden rounded-lg shadow-[0_30px_60px_-24px_rgb(0_0_0/0.9)]" style={{ aspectRatio: aspect(image), animationDelay: `${i * -1.3}s` }}>
            <Image src={image.src} unoptimized={isExternal(image.src)} alt="" fill sizes="176px" className="object-cover" />
          </div>
        </div>
      ))}
    </div>
  );
}
