"use client";

import Image from "next/image";
import { useState } from "react";
import { Expand } from "lucide-react";
import { useContent } from "@/components/ContentProvider";
import { artwork } from "@/lib/artworks";
import { isExternal } from "@/lib/pictures";
import { Accented } from "@/components/animations/Accented";
import { DragRail } from "@/components/animations/DragRail";
import { Lightbox, type LightboxItem } from "./Lightbox";

export function PackagingShowcase({ slug, title }: { slug: string; title: string }) {
  const packagingWorks = artwork(useContent(), slug);
  const items: LightboxItem[] = packagingWorks.map((product) => ({
    key: product.slug,
    image: product.image,
    alt: `${product.brand} ${product.product} packaging`,
    title: [product.brand, product.product].filter(Boolean).join(" — "),
    caption: product.category,
  }));
  const [open, setOpen] = useState<number | null>(null);

  return (
    <section aria-labelledby="packaging-gallery" className="depth-scene relative isolate overflow-hidden border-t border-line bg-paper py-12 sm:py-16">
      <div className="px-gutter text-center">
        <h2 id="packaging-gallery" className="case-heading text-snow"><Accented text={title} /></h2>
        <p className="case-body mt-3 text-muted">Drag or swipe to browse. Select an image to enlarge it.</p>
      </div>
      <DragRail id="packaging-gallery-rail" label="Packaging products" centered depth={0.65} className="[--rail-card-width:min(76vw,28rem)]">
        {packagingWorks.map((product, index) => (
          <article key={product.slug} className="rounded-2xl border border-accent/20 bg-surface p-2 shadow-[0_28px_55px_-32px_#000]">
            <button
              type="button"
              draggable={false}
              onClick={() => setOpen(index)}
              aria-label={`Enlarge ${product.brand} ${product.product}`}
              data-cursor="drag"
              className="group relative block h-[min(55svh,31rem)] w-full overflow-hidden rounded-xl bg-paper"
            >
              <Image src={product.image.src} unoptimized={isExternal(product.image.src)} alt={items[index].alt} fill draggable={false} sizes="(min-width: 600px) 448px, 76vw" className="object-contain" />
              <span aria-hidden="true" className="absolute right-3 bottom-3 grid size-9 place-items-center rounded-full bg-paper/85 text-snow group-hover:bg-accent group-hover:text-night"><Expand size={16} /></span>
            </button>
            <div className="px-3 py-4">
              <p className="eyebrow case-meta text-accent">{product.category}</p>
              <h3 className="case-subheading mt-2 text-snow">{product.brand}</h3>
              <p className="case-value mt-1 text-muted">{product.product}</p>
            </div>
          </article>
        ))}
      </DragRail>
      <Lightbox items={items} index={open} onChange={setOpen} onClose={() => setOpen(null)} tone="dark" zoomable />
    </section>
  );
}
