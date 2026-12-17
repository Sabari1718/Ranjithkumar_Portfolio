import Image from "next/image";
import type { Project } from "@/types";
import { aspect } from "@/lib/images";
import { isExternal } from "@/lib/pictures";

/** Frame proportions of a project's cover (artwork is never distorted). */
export function coverAspect(project: Project) {
  if (project.mosaic) return "16 / 9";
  return project.cover ? aspect(project.cover) : "4 / 5";
}

/** Portrait covers stand in a narrower column of the project hero. */
export function isTall(project: Project) {
  return !project.mosaic && !!project.cover && project.cover.height > project.cover.width;
}

/** `sizes` of the cover in the project hero (shared with the preload on hover). */
export function coverSizes(project: Project) {
  return isTall(project) ? "(min-width: 1024px) 32vw, (min-width: 640px) 62vw, 100vw" : "(min-width: 1024px) 44vw, 100vw";
}

/**
 * A project's cover: the original artwork on its tone, or, for the logo folio, a mosaic
 * of the logos themselves. Used by the work card and by the project hero, so the two
 * can morph into each other.
 */
export function WorkCover({
  project,
  sizes,
  eager = false,
  className = "",
}: {
  project: Project;
  sizes: string;
  /** Above the fold: load at once, at high priority (no <link rel=preload>: on phones it is read before the viewport meta and picks the largest file). */
  eager?: boolean;
  className?: string;
}) {
  if (project.mosaic) {
    return (
      <div className={`grid h-full w-full grid-cols-4 grid-rows-3 gap-px bg-ink/8 ${className}`}>
        {(project.logoImages ?? []).slice(0, 12).map((image,i) => (
          <div key={i} className="relative bg-white">
            <Image
              src={image.src}
              unoptimized={isExternal(image.src)}
              alt=""
              fill
              sizes="(min-width: 1024px) 12vw, 25vw"
              className="object-contain p-[6%]"
              {...(eager ? { loading: "eager" as const } : {})}
            />
          </div>
        ))}
      </div>
    );
  }
  if (!project.cover) return null;
  return (
    <div className={`relative h-full w-full ${className}`} style={{ background: project.coverTone }}>
      <Image
        src={project.cover.src}
        unoptimized={isExternal(project.cover.src)}
        alt=""
        fill
        sizes={sizes}
        className={project.coverFit === "contain" ? "object-contain p-[8%]" : "object-cover"}
        {...(eager ? { loading: "eager" as const, fetchPriority: "high" as const } : {})}
        {...(project.cover.blurDataURL && project.coverFit === "cover"
          ? { placeholder: "blur" as const, blurDataURL: project.cover.blurDataURL }
          : {})}
      />
    </div>
  );
}
