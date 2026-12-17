/**
 * Next.js remembers only in memory which ready-made pages are out of date. Something
 * published just before a restart would be missing until the page expires by itself, so
 * a starting server makes its pages again from the database.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || process.env.NODE_ENV !== "production" || process.env.VERCEL) return;
  const { digest } = await import("@/lib/admin-session");
  const refresh = async (tries: number) => {
    const done = await fetch(`http://127.0.0.1:${process.env.PORT ?? 3000}/admin/refresh`, { method: "POST", headers: { "x-rk-refresh": digest("refresh") } }).then((r) => r.ok, () => false);
    if (done) return;
    if (tries > 0) setTimeout(() => void refresh(tries - 1), 250);
    else console.warn("[cms] The pages could not be refreshed at the start. They refresh by themselves within 15 minutes.");
  };
  // After this function returns, the server begins to listen.
  setTimeout(() => void refresh(20), 50);
}
