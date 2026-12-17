import { randomUUID } from "node:crypto";
import { v2 as cloudinary } from "cloudinary";
import type { MediaAsset } from "@prisma/client";
import sharp from "sharp";
import { db } from "./db";

/**
 * Uploaded files. They are kept in the database, so they survive restarts and new
 * deployments. With the three CLOUDINARY_* variables set, new files go to Cloudinary instead.
 */
const MB = 1_000_000;
export const LIMITS = { image: 20 * MB, video: 60 * MB, pdf: 20 * MB } as const;
export const MAX_UPLOAD = LIMITS.video;

export const usesCloudinary = () => Boolean(process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET);

/** An upload problem the administrator can act on. */
export class UploadError extends Error {}

type Ready = { bytes: Buffer; mime: string; kind: "image" | "video" | "pdf"; width?: number; height?: number; blur?: string };

const tooLarge = (kind: string, limit: number) => new UploadError(`This ${kind} is larger than ${limit / MB} MB.`);

/** Recognises the file by its content, not by its name, and prepares it for the web. */
async function prepare(bytes: Buffer, type: string): Promise<Ready> {
  const starts = (text: string, at = 0) => bytes.subarray(at, at + text.length).toString("latin1") === text;
  if (starts("%PDF-")) {
    if (bytes.length > LIMITS.pdf) throw tooLarge("PDF", LIMITS.pdf);
    if (!bytes.subarray(-2048).includes("%%EOF")) throw new UploadError("This PDF is incomplete. Export it again and retry.");
    return { bytes, mime: "application/pdf", kind: "pdf" };
  }
  const webm = bytes.subarray(0, 4).toString("hex") === "1a45dfa3";
  if (type.startsWith("video/") || webm) {
    if (!webm && !starts("ftyp", 4)) throw new UploadError("Use an MP4 or WebM video.");
    if (starts("ftypqt", 4)) throw new UploadError("This is a QuickTime (.mov) video, which many browsers cannot play. Export it as MP4.");
    if (bytes.length > LIMITS.video) throw tooLarge("video", LIMITS.video);
    return { bytes, mime: webm ? "video/webm" : "video/mp4", kind: "video" };
  }
  if (!type.startsWith("image/")) throw new UploadError("Use an image, an MP4 or WebM video, or a PDF.");
  if (bytes.length > LIMITS.image) throw tooLarge("image", LIMITS.image);
  try {
    const { data, info } = await sharp(bytes, { limitInputPixels: 80 * MB, ...(type === "image/svg+xml" ? { density: 300 } : {}) })
      .rotate()
      .resize({ width: 2400, height: 3600, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 86 })
      .toBuffer({ resolveWithObject: true });
    const blur = await sharp(data).resize(16, 16, { fit: "inside" }).webp({ quality: 40 }).toBuffer();
    return { bytes: data, mime: "image/webp", kind: "image", width: info.width, height: info.height, blur: `data:image/webp;base64,${blur.toString("base64")}` };
  } catch {
    throw new UploadError("This image could not be read. Use JPG, PNG, WebP, AVIF, GIF or SVG.");
  }
}

function sendToCloudinary(file: Ready, id: string) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });
  return new Promise<{ publicId: string; url: string }>((resolve, reject) => {
    const options = { public_id: file.kind === "pdf" ? `${id}.pdf` : id, folder: "portfolio", resource_type: file.kind === "pdf" ? ("raw" as const) : file.kind };
    cloudinary.uploader
      .upload_stream(options, (error, result) => (result ? resolve({ publicId: result.public_id, url: result.secure_url }) : reject(error ?? Error("No answer from Cloudinary"))))
      .end(file.bytes);
  });
}

/** Checks, prepares and stores one file. */
export async function storeFile(input: { name: string; type: string; bytes: Buffer }): Promise<MediaAsset> {
  const file = await prepare(input.bytes, input.type);
  const id = randomUUID();
  const base = {
    id,
    name: input.name.trim().slice(0, 240) || "Untitled",
    mime: file.mime,
    size: file.bytes.length,
    width: file.width,
    height: file.height,
    blur: file.blur,
  };
  if (usesCloudinary()) {
    const place = await sendToCloudinary(file, id);
    return db.mediaAsset.create({ data: { ...base, ...place } });
  }
  return db.$transaction(
    async (tx) => {
      const asset = await tx.mediaAsset.create({ data: { ...base, publicId: id, url: `/media/${id}` } });
      await tx.$executeRaw`INSERT INTO "MediaFile" ("assetId", "bytes") VALUES (${id}, ${file.bytes})`;
      return asset;
    },
    { timeout: 60_000 },
  );
}

/** Deletes a file for good. The caller has checked that nothing uses it. */
export async function destroyFile(asset: MediaAsset) {
  if (asset.publicId !== asset.id && usesCloudinary()) {
    cloudinary.config({ cloud_name: process.env.CLOUDINARY_CLOUD_NAME, api_key: process.env.CLOUDINARY_API_KEY, api_secret: process.env.CLOUDINARY_API_SECRET });
    await cloudinary.uploader.destroy(asset.publicId, { resource_type: asset.mime.startsWith("image/") ? "image" : asset.mime.startsWith("video/") ? "video" : "raw" });
  }
  await db.mediaAsset.delete({ where: { id: asset.id } });
}
