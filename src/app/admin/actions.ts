"use server";

import bcrypt from "bcryptjs";
import { randomBytes } from "node:crypto";
import { refresh } from "next/cache";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { digest, getAdmin, requireAdmin, SESSION_COOKIE } from "@/lib/admin-session";
import { db } from "@/lib/db";

export type LoginState = { email: string; message?: string; errors?: { email?: string; password?: string } };

const WINDOW = 15 * 60_000;
/** Compared against when the email is wrong, so both answers take the same time. */
const NOBODY = "$2b$12$C6UzMDM.H6dfI/f/IKcEeO7ZBkZ0n0v5cY6Qz8hJ3X0yGdVJ8m0yW";

/** Counts this attempt. True once there were more than `most` in 15 minutes. */
async function tooMany(key: string, most: number) {
  const now = Date.now();
  await db.loginWindow.deleteMany({ where: { expiresAt: { lte: new Date(now) } } });
  const { attempts } = await db.loginWindow.upsert({
    where: { key },
    create: { key, attempts: 1, expiresAt: new Date(now + WINDOW) },
    update: { attempts: { increment: 1 } },
  });
  return attempts > most;
}

export async function login(_: LoginState, form: FormData): Promise<LoginState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  const errors: LoginState["errors"] = {};
  if (!email) errors.email = "Enter your email address.";
  else if (!z.email().safeParse(email).success) errors.email = "This is not a complete email address.";
  if (!password) errors.password = "Enter your password.";
  if (errors.email || errors.password) return { email, errors };

  const head = await headers();
  try {
    const address = head.get("x-forwarded-for")?.split(",")[0].trim().slice(0, 60) || "local";
    if ((await tooMany(`login:${address}`, 8)) || (await tooMany("login", 60))) return { email, message: "Too many attempts. Wait 15 minutes, then try again." };

    const user = email === process.env.ADMIN_EMAIL?.trim().toLowerCase() ? await db.adminUser.findUnique({ where: { email } }) : null;
    const right = Buffer.byteLength(password) <= 72 && (await bcrypt.compare(password, user?.passwordHash ?? NOBODY));
    if (!user || !right) return { email, message: "The email or password is not correct." };

    const token = randomBytes(32).toString("hex");
    const expires = new Date(Date.now() + 8 * 3_600_000);
    await db.$transaction([
      db.session.deleteMany({ where: { expiresAt: { lte: new Date() } } }),
      db.session.create({ data: { digest: digest(token), userId: user.id, expiresAt: expires } }),
      db.loginWindow.deleteMany({ where: { key: { in: [`login:${address}`, "login"] } } }),
      db.auditLog.create({ data: { actorId: user.id, action: "login", subject: email } }),
    ]);
    // The browser drops a `secure` cookie on a plain http:// address, such as a phone on the local network.
    (await cookies()).set(SESSION_COOKIE, token, { httpOnly: true, secure: head.get("origin")?.startsWith("https:") ?? true, sameSite: "strict", path: "/" });
  } catch (error) {
    console.error("[login]", error);
    return { email, message: "The server cannot check your details right now. Make sure the database is running, then try again." };
  }
  redirect("/admin");
}

export async function logout() {
  const session = await requireAdmin();
  await db.session.deleteMany({ where: { digest: session.digest } });
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/admin/login");
}

export type PasswordState = { ok?: boolean; message?: string; errors?: { current?: string; next?: string; repeat?: string } };

/** Sets a new password and signs out every other browser. */
export async function changePassword(_: PasswordState, form: FormData): Promise<PasswordState> {
  const session = await getAdmin();
  if (!session) return { message: "Your session has ended. Sign in again, then retry." };
  const [current, next, repeat] = ["current", "next", "repeat"].map((key) => String(form.get(key) ?? ""));
  const errors: PasswordState["errors"] = {};
  if (!current) errors.current = "Enter your current password.";
  if (next.length < 12) errors.next = "Use at least 12 characters.";
  else if (Buffer.byteLength(next) > 72) errors.next = "Use at most 72 characters.";
  else if (next === current) errors.next = "Choose a password that is different from the current one.";
  if (!errors.next && repeat !== next) errors.repeat = "The two new passwords are not the same.";
  if (Object.keys(errors).length) return { errors };
  try {
    if (await tooMany(`password:${session.userId}`, 8)) return { message: "Too many attempts. Wait 15 minutes, then try again." };
    const user = await db.adminUser.findUniqueOrThrow({ where: { id: session.userId } });
    if (!(await bcrypt.compare(current, user.passwordHash))) return { errors: { current: "This is not your current password." } };
    await db.$transaction([
      db.adminUser.update({ where: { id: user.id }, data: { passwordHash: await bcrypt.hash(next, 12) } }),
      db.session.deleteMany({ where: { userId: user.id, digest: { not: session.digest } } }),
      db.loginWindow.deleteMany({ where: { key: `password:${user.id}` } }),
      db.auditLog.create({ data: { actorId: user.id, action: "Changed", subject: "the password" } }),
    ]);
  } catch (error) {
    console.error("[password]", error);
    return { message: "Something went wrong on the server. Your password was not changed." };
  }
  refresh();
  return { ok: true, message: "Password changed. Every other browser was signed out." };
}

export async function signOutOthers(): Promise<{ ok: boolean; message: string }> {
  const session = await getAdmin();
  if (!session) return { ok: false, message: "Your session has ended. Sign in again." };
  const { count } = await db.session.deleteMany({ where: { userId: session.userId, digest: { not: session.digest } } });
  refresh();
  return { ok: true, message: count ? `${count} other ${count === 1 ? "browser was" : "browsers were"} signed out` : "No other browser was signed in" };
}
