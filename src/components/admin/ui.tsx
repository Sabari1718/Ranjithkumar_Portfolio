"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { createContext, useCallback, useContext, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { AlertTriangle, LoaderCircle, X } from "lucide-react";

type Kind = "primary" | "quiet" | "danger" | "danger-solid";
type Size = "icon" | "small" | "small-icon";

export function Button({ kind, size, busy, children, className = "", disabled, ...rest }: ComponentProps<"button"> & { kind?: Kind; size?: Size; busy?: boolean }) {
  return (
    <button type="button" data-kind={kind} data-size={size} disabled={disabled || busy} aria-busy={busy || undefined} className={`ad-btn ${className}`} {...rest}>
      {busy && <LoaderCircle size={16} className="shrink-0 animate-spin" aria-hidden="true" />}
      {children}
    </button>
  );
}

export function Switch({ checked, onChange, label, disabled }: { checked: boolean; onChange: (next: boolean) => void; label: string; disabled?: boolean }) {
  return <button type="button" role="switch" aria-checked={checked} aria-label={label} disabled={disabled} onClick={() => onChange(!checked)} className="ad-switch disabled:opacity-50" />;
}

const tones = {
  lime: "border-accent/35 bg-accent/10 text-accent",
  amber: "border-[#f5c451]/35 bg-[#f5c451]/10 text-[#f5c451]",
  grey: "border-[#3a424c] bg-white/5 text-muted",
};
export function Badge({ tone = "grey", children }: { tone?: keyof typeof tones; children: ReactNode }) {
  return <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[0.72rem] font-semibold whitespace-nowrap ${tones[tone]}`}>{children}</span>;
}

export function EmptyState({ title, text, children }: { title: string; text: string; children?: ReactNode }) {
  return (
    <div className="ad-panel grid place-items-center gap-2 px-6 py-16 text-center">
      <p className="font-display text-lg font-semibold tracking-[-0.02em]">{title}</p>
      <p className="max-w-md text-muted">{text}</p>
      {children && <div className="mt-4 flex flex-wrap justify-center gap-3">{children}</div>}
    </div>
  );
}

export function PageHead({ title, text, children }: { title: string; text?: string; children?: ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="font-display text-[clamp(1.5rem,1.2rem+1.2vw,2.1rem)] leading-tight font-bold tracking-[-0.035em]">{title}</h1>
        {text && <p className="mt-1.5 max-w-2xl text-muted">{text}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2.5">{children}</div>}
    </header>
  );
}

/** A panel that slides in from the side. `onClose` may refuse (unsaved changes) by not changing `open`. */
export function Drawer({ open, onClose, title, description, children, side = "right" }: { open: boolean; onClose: () => void; title: string; description?: string; children: ReactNode; side?: "left" | "right" }) {
  return (
    <Dialog.Root open={open} onOpenChange={(next) => !next && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="ad-overlay" />
        <Dialog.Content className="ad-layer ad-drawer" data-side={side} aria-describedby={undefined} onInteractOutside={(e) => (e.target as Element).closest?.("[data-sonner-toaster]") && e.preventDefault()}>
          <header className="flex shrink-0 items-start justify-between gap-4 border-b border-[var(--ad-edge)] px-5 py-4 sm:px-7">
            <div className="min-w-0">
              <Dialog.Title className="truncate font-display text-lg font-semibold tracking-[-0.02em]">{title}</Dialog.Title>
              {description && <p className="mt-0.5 text-[0.82rem] text-muted">{description}</p>}
            </div>
            <Dialog.Close asChild>
              <Button kind="quiet" size="icon" aria-label="Close">
                <X size={18} />
              </Button>
            </Dialog.Close>
          </header>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/** A centred dialog, above drawers. */
export function Modal({ open, onClose, title, wide, children }: { open: boolean; onClose: () => void; title: string; wide?: boolean; children: ReactNode }) {
  return (
    <Dialog.Root open={open} onOpenChange={(next) => !next && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="ad-overlay" data-top="" />
        <div className="ad-dialog-wrap">
          <Dialog.Content className="ad-layer ad-dialog" data-wide={wide ? "" : undefined} aria-describedby={undefined}>
            <header className="flex items-center justify-between gap-4 px-5 pt-4 pb-2 sm:px-6">
              <Dialog.Title className="font-display text-[1.05rem] font-semibold tracking-[-0.02em]">{title}</Dialog.Title>
              <Dialog.Close asChild>
                <Button kind="quiet" size="icon" aria-label="Close">
                  <X size={18} />
                </Button>
              </Dialog.Close>
            </header>
            {children}
          </Dialog.Content>
        </div>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

// ───────────── Questions ─────────────

type Question = { title: string; text: string; confirm: string; danger?: boolean; cancel?: string; /** A second way to say yes. */ other?: string };
type Answer = false | "confirm" | "other";
const ConfirmContext = createContext<(question: Question) => Promise<Answer>>(async () => false);

/** `if (await ask({ … }))`: a question with an accessible dialog instead of window.confirm. */
export const useConfirm = () => useContext(ConfirmContext);

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [question, setQuestion] = useState<Question | null>(null);
  const [open, setOpen] = useState(false);
  const resolve = useRef<(answer: Answer) => void>(() => {});
  const cancel = useRef<HTMLButtonElement>(null);

  const ask = useCallback((next: Question) => {
    resolve.current(false);
    setQuestion(next);
    setOpen(true);
    return new Promise<Answer>((done) => (resolve.current = done));
  }, []);
  const answer = (value: Answer) => {
    setOpen(false);
    resolve.current(value);
  };

  return (
    <ConfirmContext value={ask}>
      {children}
      <Dialog.Root open={open} onOpenChange={(next) => !next && answer(false)}>
        <Dialog.Portal>
          <Dialog.Overlay className="ad-overlay" data-top="" />
          <div className="ad-dialog-wrap">
            <Dialog.Content
              role="alertdialog"
              className="ad-layer ad-dialog p-6"
              onOpenAutoFocus={(e) => {
                e.preventDefault();
                cancel.current?.focus();
              }}
            >
              <div className="flex gap-4">
                <span className={`grid size-10 shrink-0 place-items-center rounded-full ${question?.danger ? "bg-[#ff6b6b]/12 text-[#ff8f8f]" : "bg-accent/12 text-accent"}`}>
                  <AlertTriangle size={18} aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <Dialog.Title className="font-display text-[1.05rem] leading-snug font-semibold tracking-[-0.02em] [overflow-wrap:anywhere]">{question?.title}</Dialog.Title>
                  <Dialog.Description className="mt-2 leading-relaxed text-muted [overflow-wrap:anywhere]">{question?.text}</Dialog.Description>
                </div>
              </div>
              <div className="mt-6 flex flex-wrap justify-end gap-2.5">
                <button ref={cancel} type="button" className="ad-btn" onClick={() => answer(false)}>
                  {question?.cancel ?? "Cancel"}
                </button>
                {question?.other && <Button onClick={() => answer("other")}>{question.other}</Button>}
                <Button kind={question?.danger ? "danger-solid" : "primary"} onClick={() => answer("confirm")}>
                  {question?.confirm}
                </Button>
              </div>
            </Dialog.Content>
          </div>
        </Dialog.Portal>
      </Dialog.Root>
    </ConfirmContext>
  );
}
