import { Suspense, type ReactNode } from "react";
import { Shell } from "@/components/admin/Shell";
import { PageSkeleton } from "@/components/admin/Skeleton";
import { requireAdmin } from "@/lib/admin-session";

/** The session is checked on every visit, so nothing here can be ready beforehand. */
export const instant = false;

export default function StudioLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-svh">
          <div className="hidden w-64 shrink-0 border-r border-[var(--ad-edge)] bg-[var(--ad-panel)] lg:block" />
          <div className="mx-auto w-full max-w-[78rem] px-4 pt-24 sm:px-7">
            <PageSkeleton />
          </div>
        </div>
      }
    >
      <Gate>{children}</Gate>
    </Suspense>
  );
}

/** Nothing of the studio is sent before the session is checked. Each page checks again for itself. */
async function Gate({ children }: { children: ReactNode }) {
  const { user } = await requireAdmin();
  return <Shell email={user.email}>{children}</Shell>;
}
