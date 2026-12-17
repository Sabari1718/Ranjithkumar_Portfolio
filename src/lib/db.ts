import { PrismaClient } from "@prisma/client";
const scope = globalThis as typeof globalThis & { portfolioDb?: PrismaClient };
export const db = scope.portfolioDb ?? new PrismaClient();
if (process.env.NODE_ENV !== "production") scope.portfolioDb = db;
