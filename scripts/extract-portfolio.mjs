#!/usr/bin/env node
// Extracts the original artwork from the portfolio PDF and publishes it, optimised,
// to public/images. Nothing is redrawn or regenerated: embedded images are exported
// at their native resolution and vector artwork (logos, AquaPure lockups) is
// rasterised straight from the PDF's own drawing instructions.
//
//   npm run assets:extract                         reads reference/Portfolio.pdf
//   npm run assets:extract -- path/to/file.pdf     custom location
//   npm run assets:extract -- --map-only           skip the inventory, only re-apply the map
//   npm run assets:extract -- --map-only --only=logos/   only entries whose "to" contains the text
//
// 1. Inventory (reference/extracted/, git-ignored): every page rendered as PNG, every
//    embedded raster image (alpha included) as pXX-iYY.png, the page text, plus
//    index.json and a visual contact sheet (index.html) to identify each image.
// 2. Applies reference/asset-map.json, writing WebP files into public/images/.
//    Entry kinds:
//      { "to": "x.webp", "image": "p02-i06" }                 embedded image by id
//      { "to": "x.webp", "page": 5, "rect": [x0,y0,x1,y1] }    region of a page, in PDF points
//    Options: dpi (crops, default 400), background ("transparent" | "#rrggbb", default
//    white), skipImages (["WxH", ...] images to leave out of a crop, e.g. drop shadows),
//    knockout (true, or a rect: leave out filled shapes matching the crop rect / that
//    rect, e.g. the card behind a logo), trim (true: trim transparent margins), maxSize (longest side, px),
//    quality (WebP quality, default 88).
//    Page-sized background textures are always left out of crops.
// 3. Re-runs scripts/sync-assets.mjs so the image manifest is up to date.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import * as mupdf from "mupdf";

const require = createRequire(import.meta.url);
const sharp = require("sharp");

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const flags = new Set(args.filter((a) => a.startsWith("--")));
const pdfArg = args.find((a) => !a.startsWith("--"));
const pdfPath = resolve(pdfArg ?? join(root, "reference", "Portfolio.pdf"));
const outDir = join(root, "reference", "extracted");
const publicImages = join(root, "public", "images");
const pageDpi = Number(process.env.PAGE_DPI ?? 144);
const MIN_SIDE = 48; // ignore tiny decorative images

if (!existsSync(pdfPath)) {
  console.error(`\n[extract] PDF not found at ${pdfPath}`);
  console.error("[extract] Place Portfolio.pdf in the reference/ folder, or pass its path as an argument.\n");
  process.exit(1);
}

const doc = mupdf.Document.openDocument(readFileSync(pdfPath), "application/pdf");
const pageCount = doc.countPages();
const rgb = mupdf.ColorSpace.DeviceRGB;
const pad = (n) => String(n).padStart(2, "0");

/** RGBA PNG bytes for an embedded image, with its soft mask applied when present. */
function imageToPng(image) {
  let pix = image.toPixmap();
  const cs = pix.getColorSpace();
  if (!cs || (cs.getName?.() !== "DeviceRGB" && !cs.isRGB?.())) {
    pix = pix.convertToColorSpace(rgb, true);
  }
  const mask = image.getMask?.();
  if (mask && !pix.getAlpha()) {
    try {
      const maskPix = mask.toPixmap();
      if (maskPix.getWidth() === pix.getWidth() && maskPix.getHeight() === pix.getHeight()) {
        const w = pix.getWidth();
        const h = pix.getHeight();
        const out = new mupdf.Pixmap(rgb, [0, 0, w, h], true);
        const src = pix.getPixels();
        // getNumberOfComponents() already includes the alpha channel (fz_pixmap n)
        const srcN = pix.getNumberOfComponents();
        const srcStride = pix.getStride();
        const m = maskPix.getPixels();
        const mStride = maskPix.getStride();
        const mN = maskPix.getNumberOfComponents();
        const dst = out.getPixels();
        const dStride = out.getStride();
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            const s = y * srcStride + x * srcN;
            const d = y * dStride + x * 4;
            const a = m[y * mStride + x * mN];
            // mupdf pixmaps with alpha are premultiplied
            dst[d] = (src[s] * a) / 255;
            dst[d + 1] = (src[s + 1] * a) / 255;
            dst[d + 2] = (src[s + 2] * a) / 255;
            dst[d + 3] = a;
          }
        }
        return out.asPNG();
      }
    } catch (err) {
      console.warn(`[extract] could not apply soft mask: ${err.message}`);
    }
  }
  return pix.asPNG();
}

/** Embedded images of a page in drawing order, numbered like the inventory (pXX-iYY). */
const pageImageCache = new Map();
function pageImages(pageNo) {
  if (pageImageCache.has(pageNo)) return pageImageCache.get(pageNo);
  const page = doc.loadPage(pageNo - 1);
  const list = [];
  page.toStructuredText("preserve-images").walk({
    onImageBlock(bbox, _transform, image) {
      if (image.getWidth() < MIN_SIDE || image.getHeight() < MIN_SIDE) return;
      list.push({ id: `p${pad(pageNo)}-i${pad(list.length + 1)}`, bbox, image });
    },
  });
  pageImageCache.set(pageNo, list);
  return list;
}

// ---------------------------------------------------------------------------
// 1. Inventory
// ---------------------------------------------------------------------------
if (!flags.has("--map-only")) {
  mkdirSync(join(outDir, "pages"), { recursive: true });
  mkdirSync(join(outDir, "images"), { recursive: true });
  mkdirSync(join(outDir, "text"), { recursive: true });
  const index = [];
  console.log(`[extract] ${pageCount} pages in ${pdfPath}`);
  for (let p = 1; p <= pageCount; p++) {
    const page = doc.loadPage(p - 1);
    const [x0, y0, x1, y1] = page.getBounds();
    const s = pageDpi / 72;
    writeFileSync(
      join(outDir, "pages", `page-${pad(p)}.png`),
      page.toPixmap(mupdf.Matrix.scale(s, s), rgb, false, true).asPNG(),
    );
    writeFileSync(join(outDir, "text", `page-${pad(p)}.txt`), page.toStructuredText().asText());
    const imgs = pageImages(p);
    for (const { id, bbox, image } of imgs) {
      writeFileSync(join(outDir, "images", `${id}.png`), imageToPng(image));
      index.push({
        id,
        page: p,
        width: image.getWidth(),
        height: image.getHeight(),
        // where the image is drawn on the page, in PDF points
        rect: bbox.map((v, i) => Math.round(v - (i % 2 ? y0 : x0))),
        pageSize: [Math.round(x1 - x0), Math.round(y1 - y0)],
      });
    }
    console.log(`[extract] page ${p}: rendered at ${pageDpi} DPI, ${imgs.length} embedded image(s)`);
  }
  writeFileSync(join(outDir, "index.json"), JSON.stringify({ source: pdfPath, pageDpi, images: index }, null, 2));

  const sheet = `<!doctype html><meta charset="utf-8"><title>Portfolio.pdf — extracted assets</title>
<style>body{font:13px system-ui;background:#111;color:#eee;margin:24px}h2{margin:32px 0 8px}
.grid{display:flex;flex-wrap:wrap;gap:12px}figure{margin:0;background:#1c1c1c;padding:8px}
img{display:block;max-width:220px;max-height:220px;background:repeating-conic-gradient(#2a2a2a 0 25%,#202020 0 50%) 0 0/16px 16px}
figcaption{margin-top:6px;font-family:ui-monospace,monospace}.page{max-width:420px;max-height:none}</style>
<h1>Portfolio.pdf — extracted assets</h1>
<p>Map images and page regions to website files in <code>reference/asset-map.json</code>, then run <code>npm run assets:extract -- --map-only</code>.</p>
${Array.from({ length: pageCount }, (_, i) => {
  const imgs = index.filter((x) => x.page === i + 1);
  return `<h2>Page ${i + 1}</h2><div class="grid"><figure><img class="page" src="pages/page-${pad(i + 1)}.png"><figcaption>page-${pad(i + 1)}.png</figcaption></figure>${imgs
    .map((x) => `<figure><img src="images/${x.id}.png"><figcaption>${x.id} · ${x.width}×${x.height} · [${x.rect}]</figcaption></figure>`)
    .join("")}</div>`;
}).join("\n")}`;
  writeFileSync(join(outDir, "index.html"), sheet);
}

// ---------------------------------------------------------------------------
// 2. Asset map
// ---------------------------------------------------------------------------

/**
 * A device that forwards everything to `target` except page-sized background
 * textures, listed images (drop shadows) and, optionally, fills matching `knockout`.
 */
// mupdf.js wraps the Shade/Image arguments of device callbacks without taking a reference,
// so when those wrappers are garbage-collected the shared resource is released one time
// too many and later renders read freed memory. Keeping the wrappers alive avoids that.
const pinned = [];
function filteredDevice(target, { pageWidth, skipImages = [], knockout = null }) {
  // "WxH" with a 2px tolerance: drop shadows exported from design tools vary by a pixel
  const skipDims = skipImages.map((d) => d.split("x").map(Number));
  const near = (a, b) => a.every((v, i) => Math.abs(v - b[i]) <= 4);
  const fwd = (name) => (...a) => target[name](...a);
  return new mupdf.Device({
    fillPath(path, evenOdd, ctm, cs, color, alpha) {
      if (knockout && near(path.getBounds(null, ctm), knockout)) return;
      target.fillPath(path, evenOdd, ctm, cs, color, alpha);
    },
    fillImage(image, ctm, alpha) {
      pinned.push(image);
      const drawnWidth = Math.hypot(ctm[0], ctm[1]);
      if (drawnWidth >= pageWidth * 0.9) return;
      const w = image.getWidth();
      const h = image.getHeight();
      if (skipDims.some(([sw, sh]) => Math.abs(sw - w) <= 2 && Math.abs(sh - h) <= 2)) return;
      target.fillImage(image, ctm, alpha);
    },
    strokePath: fwd("strokePath"),
    clipPath: fwd("clipPath"),
    clipStrokePath: fwd("clipStrokePath"),
    fillText: fwd("fillText"),
    strokeText: fwd("strokeText"),
    clipText: fwd("clipText"),
    clipStrokeText: fwd("clipStrokeText"),
    ignoreText: fwd("ignoreText"),
    fillShade(shade, ctm, alpha) {
      pinned.push(shade);
      target.fillShade(shade, ctm, alpha);
    },
    fillImageMask(image, ...rest) {
      pinned.push(image);
      target.fillImageMask(image, ...rest);
    },
    clipImageMask(image, ctm) {
      pinned.push(image);
      target.clipImageMask(image, ctm);
    },
    popClip: fwd("popClip"),
    beginMask: fwd("beginMask"),
    endMask: fwd("endMask"),
    beginGroup: fwd("beginGroup"),
    endGroup: fwd("endGroup"),
    beginTile: (...a) => target.beginTile(...a),
    endTile: fwd("endTile"),
    beginLayer: fwd("beginLayer"),
    endLayer: fwd("endLayer"),
  });
}

function hexToRgb(hex) {
  const n = parseInt(hex.replace("#", ""), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** Renders a rect of a page (PDF points) to PNG bytes. */
function renderRegion(entry) {
  const page = doc.loadPage(entry.page - 1);
  const [px0, py0, px1] = page.getBounds();
  const s = (entry.dpi ?? 400) / 72;
  const [x0, y0, x1, y1] = entry.rect;
  const bbox = [Math.round((px0 + x0) * s), Math.round((py0 + y0) * s), Math.round((px0 + x1) * s), Math.round((py0 + y1) * s)];
  const transparent = entry.background === "transparent";
  const pix = new mupdf.Pixmap(rgb, bbox, transparent);
  if (transparent) pix.clear(); // no value: fully transparent (a value would also set alpha to 255)
  else if (entry.background) {
    const [r, g, b] = hexToRgb(entry.background);
    const data = pix.getPixels();
    for (let i = 0; i < data.length; i += 3) {
      data[i] = r;
      data[i + 1] = g;
      data[i + 2] = b;
    }
  } else pix.clear(255);
  const draw = new mupdf.DrawDevice(mupdf.Matrix.scale(s, s), pix);
  const dev = filteredDevice(draw, {
    pageWidth: px1 - px0,
    skipImages: entry.skipImages,
    knockout: entry.knockout
      ? (Array.isArray(entry.knockout) ? entry.knockout : entry.rect).map((v, i) => v + (i % 2 ? py0 : px0))
      : null,
  });
  page.run(dev, mupdf.Matrix.identity);
  dev.close();
  draw.close();
  return pix.asPNG();
}

async function writeOutput(png, entry) {
  const dest = join(publicImages, entry.to);
  mkdirSync(dirname(dest), { recursive: true });
  let img = sharp(png);
  if (entry.trim) img = sharp(await img.trim({ threshold: 1 }).toBuffer());
  if (entry.maxSize) img = img.resize(entry.maxSize, entry.maxSize, { fit: "inside", withoutEnlargement: true });
  const ext = entry.to.slice(entry.to.lastIndexOf(".") + 1).toLowerCase();
  if (ext === "webp") img = img.webp({ quality: entry.quality ?? 88, alphaQuality: 100, effort: 6, smartSubsample: true });
  else if (ext === "avif") img = img.avif({ quality: entry.quality ?? 60 });
  else if (ext === "png") img = img.png({ compressionLevel: 9 });
  else if (ext === "jpg" || ext === "jpeg") img = img.jpeg({ quality: entry.quality ?? 88, mozjpeg: true });
  else throw new Error(`unsupported output type .${ext}`);
  const info = await img.toFile(dest);
  console.log(`[extract] -> public/images/${entry.to} (${info.width}×${info.height}, ${Math.round(info.size / 1024)} KB)`);
}

const mapPath = join(root, "reference", "asset-map.json");
if (existsSync(mapPath)) {
  const map = JSON.parse(readFileSync(mapPath, "utf8"));
  const entries = Array.isArray(map) ? map : map.assets ?? [];
  let failed = 0;
  const only = args.find((a) => a.startsWith("--only="))?.slice(7);
  for (const entry of entries) {
    if (!entry.to || (only && !entry.to.includes(only))) continue;
    try {
      let png;
      if (entry.image) {
        const pageNo = Number(entry.image.slice(1, 3));
        const found = pageImages(pageNo).find((x) => x.id === entry.image);
        if (!found) throw new Error(`embedded image ${entry.image} not found`);
        png = imageToPng(found.image);
      } else if (entry.page && Array.isArray(entry.rect)) {
        png = renderRegion(entry);
      } else {
        throw new Error(`needs "image" or "page" + "rect"`);
      }
      await writeOutput(png, entry);
    } catch (err) {
      failed += 1;
      console.error(`[extract] ${entry.to}: ${err.message}`);
    }
  }
  if (failed) process.exitCode = 1;
} else {
  console.log("[extract] No reference/asset-map.json yet. Open reference/extracted/index.html to identify artwork.");
}

spawnSync(process.execPath, [join(root, "scripts", "sync-assets.mjs")], { stdio: "inherit" });
