"use client";

import { Eye, EyeOff } from "lucide-react";
import { useRef, useState, type ComponentProps } from "react";

/** A password input with an eye to show what is typed. Hidden until asked. */
export function PasswordField({ id, label, error, icon, hint, ...rest }: ComponentProps<"input"> & { id: string; label: string; error?: string; icon?: React.ReactNode; hint?: string }) {
  const [show, setShow] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const note = error ?? hint;
  const toggle = () => {
    const el = input.current!;
    const focused = document.activeElement === el;
    const caret = [el.selectionStart, el.selectionEnd] as const;
    setShow(!show);
    // Changing the type moves the caret to the start: put it back.
    if (focused) requestAnimationFrame(() => el.setSelectionRange(...caret));
  };
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-[0.84rem] font-medium">
        {label}
      </label>
      <div className="relative">
        {icon && <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted">{icon}</span>}
        <input ref={input} id={id} type={show ? "text" : "password"} autoCapitalize="none" spellCheck={false} aria-invalid={Boolean(error)} aria-describedby={note ? `${id}-note` : undefined} className={`ad-input !pr-12 ${icon ? "!pl-11" : ""}`} {...rest} />
        <button
          type="button"
          aria-label={show ? "Hide password" : "Show password"}
          aria-pressed={show}
          aria-controls={id}
          onMouseDown={(e) => e.preventDefault()}
          onClick={toggle}
          className="absolute top-1/2 right-1.5 grid size-9 -translate-y-1/2 place-items-center rounded-lg text-muted transition-colors hover:bg-white/5 hover:text-accent"
        >
          {show ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </div>
      {note && (
        <p id={`${id}-note`} role={error ? "alert" : undefined} className={`mt-1.5 text-[0.8rem] ${error ? "font-medium text-[#ff8f8f]" : "text-muted"}`}>
          {note}
        </p>
      )}
    </div>
  );
}
