import { connection } from "next/server";
import { db } from "@/lib/db";

const CHUNK = 1 << 20;

/** Streams an uploaded file from the database, whole or the part that was asked for (video seeking). */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  const asset = await db.mediaAsset.findUnique({ where: { id } });
  if (!asset || asset.publicId !== id) return new Response(null, { status: 404 });

  let start = 0;
  let end = asset.size - 1;
  const range = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get("range") ?? "");
  const partial = Boolean(range && (range[1] || range[2]));
  if (partial) {
    if (range![1]) {
      start = Number(range![1]);
      if (range![2]) end = Math.min(end, Number(range![2]));
    } else start = Math.max(0, asset.size - Number(range![2]));
    if (start > end) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${asset.size}` } });
  }

  let at = start;
  const body = new ReadableStream<Uint8Array>({
    async pull(controller) {
      const size = Math.min(CHUNK, end - at + 1);
      const rows = await db.$queryRaw<{ bytes: Uint8Array }[]>`SELECT substring("bytes" from ${at + 1}::int for ${size}::int) AS bytes FROM "MediaFile" WHERE "assetId" = ${id}`;
      if (!rows[0]?.bytes?.length) return controller.error(Error(`The bytes of ${id} are missing`));
      controller.enqueue(new Uint8Array(rows[0].bytes));
      at += rows[0].bytes.length;
      if (at > end) controller.close();
    },
  });

  return new Response(body, {
    status: partial ? 206 : 200,
    headers: {
      "Content-Type": asset.mime,
      "Content-Length": String(end - start + 1),
      "Accept-Ranges": "bytes",
      "Content-Disposition": `inline; filename*=UTF-8''${encodeURIComponent(asset.name)}`,
      "X-Content-Type-Options": "nosniff",
      // The browser's PDF viewer does not run inside a sandbox.
      ...(asset.mime === "application/pdf" ? {} : { "Content-Security-Policy": "default-src 'none'; sandbox" }),
      // A replaced file gets a new address, so this one never changes.
      "Cache-Control": "public, max-age=31536000, immutable",
      ...(partial ? { "Content-Range": `bytes ${start}-${end}/${asset.size}` } : {}),
    },
  });
}
