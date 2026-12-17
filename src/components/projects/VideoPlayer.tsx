"use client";

import Image from "next/image";
import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { useContent } from "@/components/ContentProvider";
import { picture, isExternal } from "@/lib/pictures";
import { videoSource } from "@/lib/video";

const disc = "absolute top-1/2 left-1/2 grid size-16 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-accent text-night shadow-[0_18px_40px_-14px_rgb(0_0_0/0.9)] transition-transform duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover:scale-110 sm:size-20";

/**
 * One video in a 16:9 frame. Nothing is downloaded from YouTube or Vimeo, and no video
 * file is loaded, until the visitor presses Play.
 */
export function VideoPlayer({ url, title, thumbnail }: { url: string; title: string; thumbnail?: string }) {
  const [playing, setPlaying] = useState(false);
  const source = videoSource(url);
  const poster = picture(useContent(), thumbnail);
  const posterSrc = poster?.src ?? (source.kind === "embed" ? source.poster : undefined);
  const frame = "relative aspect-video w-full overflow-hidden rounded-[clamp(0.6rem,1.4vw,1.1rem)] border border-line bg-surface";

  if (playing && source.kind !== "link")
    return (
      <div className={frame}>
        {source.kind === "file" ? (
          <video src={source.src} poster={poster?.src} controls autoPlay playsInline aria-label={title} className="size-full bg-black object-contain" />
        ) : (
          <iframe src={source.src} title={title} allow="autoplay; fullscreen; picture-in-picture; encrypted-media" allowFullScreen className="size-full" />
        )}
      </div>
    );

  const face = (
    <>
      {posterSrc ? (
        <Image src={posterSrc} unoptimized={isExternal(posterSrc)} alt="" fill sizes="(min-width: 1024px) 60vw, 92vw" className="object-cover transition-transform duration-[1.1s] ease-[var(--ease-settle)] group-hover:scale-[1.04]" />
      ) : source.kind === "file" ? (
        // the first frame of the video stands in for a missing thumbnail
        <video src={`${source.src}#t=0.1`} preload="metadata" muted playsInline tabIndex={-1} aria-hidden="true" className="pointer-events-none size-full object-cover" />
      ) : (
        <span aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,var(--color-surface-raised),transparent_70%)]" />
      )}
      <span aria-hidden="true" className="absolute inset-0 bg-paper/25 transition-colors duration-500 group-hover:bg-paper/10" />
      <span aria-hidden="true" className={disc}>
        {source.kind === "link" ? (
          <ArrowUpRight size={26} />
        ) : (
          <svg viewBox="0 0 24 24" className="ml-1 size-6 fill-current sm:size-7">
            <path d="M6 3.8v16.4c0 .8.9 1.3 1.6.9l13-8.2c.6-.4.6-1.4 0-1.8l-13-8.2C6.9 2.5 6 3 6 3.8z" />
          </svg>
        )}
      </span>
    </>
  );
  return source.kind === "link" ? (
    <a href={source.src} target="_blank" rel="noreferrer" aria-label={`Watch ${title} (opens in a new tab)`} data-cursor="link" className={`group block ${frame}`}>
      {face}
    </a>
  ) : (
    <button type="button" onClick={() => setPlaying(true)} aria-label={`Play ${title}`} data-cursor="link" className={`group block ${frame}`}>
      {face}
    </button>
  );
}
