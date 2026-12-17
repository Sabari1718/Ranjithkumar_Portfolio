import { revalidateTag } from "next/cache";
import { getAdmin } from "@/lib/admin-session";
import { usageIndex } from "@/lib/cms-store";
import type { Values } from "@/lib/content-fields";
import { db } from "@/lib/db";
import { destroyFile, MAX_UPLOAD, storeFile, UploadError } from "@/lib/media-files";
import { CONTENT_TAG } from "@/lib/published";

const fail = (status: number, message: string) => Response.json({ ok: false, message }, { status });

/**
 * Receives one file as the request body, so the browser can report real progress.
 * `?name=` is its name; `?replace=<id>` puts it wherever that file was used.
 */
export async function POST(request: Request) {
  const admin = await getAdmin();
  if (!admin) return fail(401, "Your session has ended. Sign in again.");
  const origin = request.headers.get("origin");
  if (!origin || new URL(origin).host !== request.headers.get("host")) return fail(403, "This request came from another site.");
  const length = Number(request.headers.get("content-length"));
  if (!length) return fail(400, "Choose a file.");
  if (length > MAX_UPLOAD) return fail(413, `This file is larger than ${MAX_UPLOAD / 1_000_000} MB.`);

  const query = new URL(request.url).searchParams;
  const replace = query.get("replace");
  try {
    const old = replace ? await db.mediaAsset.findUnique({ where: { id: replace } }) : null;
    if (replace && !old) return fail(404, "The file to replace no longer exists.");
    const type = request.headers.get("content-type") ?? "";
    const asset = await storeFile({ name: query.get("name") ?? "", type, bytes: Buffer.from(await request.arrayBuffer()) });

    if (old) {
      if (old.mime.split("/")[0] !== asset.mime.split("/")[0]) {
        await destroyFile(asset);
        return fail(400, "Replace a file with one of the same kind.");
      }
      const swap = (values: Values) => Object.fromEntries(Object.entries(values).map(([k, v]) => [k, v.replaceAll(old.url, asset.url)]));
      await db.$transaction(async (tx) => {
        const rows = (await tx.contentEntry.findMany()).filter((row) => JSON.stringify([row.draft, row.published]).includes(old.url));
        for (const row of rows)
          await tx.contentEntry.update({ where: { id: row.id }, data: { draft: swap(row.draft as Values), ...(row.published ? { published: swap(row.published as Values) } : {}) } });
      });
      // Only now is nothing pointing at the old file any more.
      if (!(await usageIndex())(old.url).length) await destroyFile(old);
      revalidateTag(CONTENT_TAG, { expire: 0 });
    }
    await db.auditLog.create({ data: { actorId: admin.userId, action: old ? "Replaced a file with" : "Uploaded", subject: asset.name } });
    return Response.json({ ok: true, media: { id: asset.id, url: asset.url, name: asset.name, mime: asset.mime, size: asset.size, width: asset.width, height: asset.height } });
  } catch (error) {
    if (error instanceof UploadError) return fail(400, error.message);
    console.error("[cms] upload", error);
    return fail(500, "The file could not be stored. Nothing was changed.");
  }
}
