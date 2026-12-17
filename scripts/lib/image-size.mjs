// Minimal, dependency-free image dimension reader for PNG, JPEG, WebP, GIF and SVG.
// Used by the asset sync script so components can reserve exact aspect ratios.
import { readFileSync } from "node:fs";

function png(buf) {
  if (buf.length < 24 || buf.readUInt32BE(0) !== 0x89504e47) return null;
  return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) };
}

function gif(buf) {
  if (buf.toString("ascii", 0, 3) !== "GIF") return null;
  return { w: buf.readUInt16LE(6), h: buf.readUInt16LE(8) };
}

function jpeg(buf) {
  if (buf[0] !== 0xff || buf[1] !== 0xd8) return null;
  let i = 2;
  while (i < buf.length) {
    if (buf[i] !== 0xff) {
      i++;
      continue;
    }
    const marker = buf[i + 1];
    // SOF0..SOF15 except DHT(C4), JPG(C8), DAC(CC)
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
      return { h: buf.readUInt16BE(i + 5), w: buf.readUInt16BE(i + 7) };
    }
    const len = buf.readUInt16BE(i + 2);
    i += 2 + len;
  }
  return null;
}

function webp(buf) {
  if (buf.toString("ascii", 0, 4) !== "RIFF" || buf.toString("ascii", 8, 12) !== "WEBP") return null;
  const chunk = buf.toString("ascii", 12, 16);
  if (chunk === "VP8X") {
    return { w: 1 + buf.readUIntLE(24, 3), h: 1 + buf.readUIntLE(27, 3) };
  }
  if (chunk === "VP8 ") {
    return { w: buf.readUInt16LE(26) & 0x3fff, h: buf.readUInt16LE(28) & 0x3fff };
  }
  if (chunk === "VP8L") {
    const b = buf.readUInt32LE(21);
    return { w: 1 + (b & 0x3fff), h: 1 + ((b >> 14) & 0x3fff) };
  }
  return null;
}

function svg(buf) {
  const text = buf.toString("utf8", 0, Math.min(buf.length, 4096));
  const vb = text.match(/viewBox\s*=\s*["']\s*[-\d.]+[\s,]+[-\d.]+[\s,]+([\d.]+)[\s,]+([\d.]+)/i);
  if (vb) return { w: Math.round(Number(vb[1])), h: Math.round(Number(vb[2])) };
  const w = text.match(/\swidth\s*=\s*["']([\d.]+)/i);
  const h = text.match(/\sheight\s*=\s*["']([\d.]+)/i);
  if (w && h) return { w: Math.round(Number(w[1])), h: Math.round(Number(h[1])) };
  return null;
}

/** Returns { w, h } or null when the format is unknown. */
export function imageSize(file) {
  const buf = readFileSync(file);
  const lower = file.toLowerCase();
  if (lower.endsWith(".svg")) return svg(buf);
  return png(buf) ?? jpeg(buf) ?? webp(buf) ?? gif(buf);
}
