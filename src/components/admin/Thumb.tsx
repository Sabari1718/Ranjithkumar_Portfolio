import Image from "next/image";
import { FileText, Film, ImageOff } from "lucide-react";
import { isExternal } from "@/lib/pictures";
import { videoSource } from "@/lib/video";

/** A small preview of any file the CMS knows: image, video or PDF. Fills its box. */
export function Thumb({ src, mime, fit = "cover", sizes = "200px" }: { src?: string; mime?: string; fit?: "cover" | "contain"; sizes?: string }) {
  if (!src) return <Blank icon={ImageOff} />;
  if (mime === "application/pdf" || src.endsWith(".pdf")) return <Blank icon={FileText} label="PDF" />;
  if (mime?.startsWith("video/")) return <video src={`${src}#t=0.1`} preload="metadata" muted playsInline tabIndex={-1} className="pointer-events-none absolute inset-0 size-full bg-black object-cover" />;
  return (
    <span className="ad-checker absolute inset-0">
      <Image src={src} unoptimized={isExternal(src)} alt="" fill sizes={sizes} draggable={false} className={fit === "contain" ? "object-contain p-1" : "object-cover"} />
    </span>
  );
}

/** Preview of a video address: the file itself, the YouTube picture, or a sign. */
export function VideoThumb({ url }: { url: string }) {
  const source = videoSource(url);
  if (source.kind === "file") return <Thumb src={source.src} mime="video/mp4" />;
  return source.kind === "embed" && source.poster ? <Thumb src={source.poster} /> : <Blank icon={Film} label="Link" />;
}

function Blank({ icon: Icon, label }: { icon: typeof Film; label?: string }) {
  return (
    <span className="absolute inset-0 grid place-content-center justify-items-center gap-1 bg-[var(--ad-raised)] text-muted">
      <Icon size={18} aria-hidden="true" />
      {label && <span className="text-[0.65rem] font-semibold">{label}</span>}
    </span>
  );
}
