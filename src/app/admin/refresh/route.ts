import { timingSafeEqual } from "node:crypto";
import { revalidateTag } from "next/cache";
import { digest } from "@/lib/admin-session";
import { CONTENT_TAG } from "@/lib/published";

/** Only for this server itself, when it starts (instrumentation.ts). */
export async function POST(request: Request) {
  const given = Buffer.from(request.headers.get("x-rk-refresh") ?? "");
  const expected = Buffer.from(digest("refresh"));
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return new Response(null, { status: 404 });
  revalidateTag(CONTENT_TAG, { expire: 0 });
  return new Response(null, { status: 204 });
}
