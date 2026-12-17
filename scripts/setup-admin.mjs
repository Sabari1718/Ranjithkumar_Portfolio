import "./lib/env.mjs";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
const db = new PrismaClient();
try {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  if (!email) throw Error("Set ADMIN_EMAIL first.");
  if (!(await db.adminUser.findUnique({ where: { email } }))) {
    const password = process.env.ADMIN_INITIAL_PASSWORD;
    if (!password || Buffer.byteLength(password) > 72 || password.length < 8) throw Error("Set ADMIN_INITIAL_PASSWORD in .env (8 to 72 characters) for the first run.");
    await db.adminUser.create({ data: { email, passwordHash: await bcrypt.hash(password, 12) } });
  }
  for (const key of ["opening","hero","about","contact","navigation","footer"]) {
    await db.contentEntry.upsert({ where: { module_key: { module: "photo", key } }, create: { module: "photo", key, draft: {} }, update: {} });
  }
  console.log("Administrator and photo slots ready. Remove ADMIN_INITIAL_PASSWORD from your environment.");
} finally {
  await db.$disconnect();
}
