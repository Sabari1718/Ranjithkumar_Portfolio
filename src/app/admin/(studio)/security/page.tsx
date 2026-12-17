import type { Metadata } from "next";
import { CircleCheck, CircleDashed } from "lucide-react";
import { Security } from "@/components/admin/Security";
import { PageHead } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin-session";
import { db } from "@/lib/db";
import { usesCloudinary } from "@/lib/media-files";

/** Always read fresh from the database; a skeleton shows meanwhile. */
export const instant = false;

export const metadata: Metadata = { title: "Account & security" };

export default async function Page() {
  const session = await requireAdmin();
  const others = await db.session.count({ where: { userId: session.userId, expiresAt: { gt: new Date() }, digest: { not: session.digest } } });
  const cloud = usesCloudinary();
  const services = [
    { name: "Database", on: true, text: "PostgreSQL, set with DATABASE_URL. All content is stored here." },
    { name: "Files in the database", on: !cloud, text: cloud ? "Files uploaded before Cloudinary was set up still work." : "Uploaded images, videos and PDFs are stored permanently in PostgreSQL." },
    { name: "Cloudinary", on: cloud, text: cloud ? "New files are stored here." : "Optional. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET on the server to store new files there." },
  ];
  return (
    <>
      <PageHead title="Account & security" text="Your sign-in details. They are never shown on the website." />
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <Security email={session.user.email} others={others} />
        <section className="ad-panel p-5 sm:p-7">
          <h2 className="font-display text-lg font-semibold tracking-[-0.02em]">Services</h2>
          <ul className="mt-4 space-y-4">
            {services.map(({ name, on, text }) => (
              <li key={name} className="flex gap-3">
                {on ? <CircleCheck size={18} aria-hidden="true" className="mt-0.5 shrink-0 text-accent" /> : <CircleDashed size={18} aria-hidden="true" className="mt-0.5 shrink-0 text-muted" />}
                <span>
                  <span className="font-medium">
                    {name} <span className="text-muted">({on ? "in use" : "not in use"})</span>
                  </span>
                  <span className="block text-[0.82rem] text-muted">{text}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
