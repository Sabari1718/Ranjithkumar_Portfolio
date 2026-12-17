import { MagneticButton } from "@/components/animations/MagneticButton";

export default function NotFound() {
  return (
    <main id="main" className="flex min-h-[100svh] flex-col justify-center px-gutter pt-[var(--nav-h)]">
      <p className="eyebrow text-muted">404</p>
      <h1 className="display mt-4 text-[clamp(3rem,12vw,12rem)]">Not found.</h1>
      <p className="mt-6 max-w-[28rem] text-ink/65">This page does not exist. The work is one click away.</p>
      <div className="mt-10">
        <MagneticButton href="/work" icon="right">
          View the work
        </MagneticButton>
      </div>
    </main>
  );
}
