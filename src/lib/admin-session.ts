import { createHmac } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { db } from "@/lib/db";

export const SESSION_COOKIE = "rk_session_browser";

/** Sessions are stored as a keyed digest, so the database alone cannot sign anyone in. */
export function digest(token: string) {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 32) throw Error("Configure AUTH_SECRET with at least 32 random characters.");
  return createHmac("sha256", secret).update(token).digest("hex");
}

/** The signed-in administrator, or null. Looked up once per request. */
export const getAdmin = cache(async () => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const session = await db.session.findUnique({ where: { digest: digest(token) }, include: { user: { select: { email: true } } } });
  return session && session.expiresAt > new Date() ? session : null;
});

/** For admin pages: sends anyone who is not signed in to the login page. */
export async function requireAdmin() {
  return (await getAdmin()) ?? redirect("/admin/login");
}
