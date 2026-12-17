/** Shown while a page of the admin loads. */
export function PageSkeleton() {
  return (
    <div role="status" aria-label="Loading">
      <div className="ad-skeleton h-9 w-56" />
      <div className="ad-skeleton mt-3 h-5 w-full max-w-md" />
      <div className="mt-8 space-y-2.5">
        {[0, 1, 2, 3, 4].map((n) => (
          <div key={n} className="ad-skeleton h-[4.75rem]" style={{ opacity: 1 - n * 0.16 }} />
        ))}
      </div>
    </div>
  );
}
