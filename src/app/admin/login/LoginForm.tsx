"use client";

import { ArrowRight, CircleAlert, LockKeyhole, Mail } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { useActionState, useEffect, useRef, useState } from "react";
import { PasswordField } from "@/components/admin/PasswordField";
import { Button } from "@/components/admin/ui";
import { login, type LoginState } from "../actions";

const start: LoginState = { email: "" };

export function LoginForm() {
  const [state, submit, busy] = useActionState(login, start);
  const form = useRef<HTMLFormElement>(null);
  const [emailReady, setEmailReady] = useState(false);
  const [passwordReady, setPasswordReady] = useState(false);
  const reduce = useReducedMotion();
  const { email, message, errors } = state;

  // After a refusal, go to the field that needs attention.
  useEffect(() => {
    if (state === start) return;
    form.current?.querySelector<HTMLInputElement>(errors?.email ? "#login-email" : "#login-password")?.focus();
  }, [state, errors]);

  return (
    <motion.div key={message ?? ""} initial={false} animate={message && !reduce ? { x: [0, -8, 7, -4, 0] } : { x: 0 }} transition={{ duration: 0.4 }}>
      <form ref={form} action={submit} autoComplete="off" noValidate className="ad-panel space-y-5 p-6 sm:p-8">
        <div>
          <h1 className="font-display text-2xl leading-tight font-bold tracking-[-0.035em]">Welcome back</h1>
          <p className="mt-1.5 text-muted">Sign in to manage your portfolio.</p>
        </div>
        {message && (
          <p role="alert" className="flex items-start gap-2.5 rounded-xl border border-[#ff6b6b]/35 bg-[#ff6b6b]/10 px-3.5 py-3 font-medium text-[#ffa3a3]">
            <CircleAlert size={17} aria-hidden="true" className="mt-0.5 shrink-0" /> {message}
          </p>
        )}
        <div>
          <label htmlFor="login-email" className="mb-1.5 block text-[0.84rem] font-medium">
            Email address
          </label>
          <div className="relative">
            <Mail size={17} aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted" />
            <input
              id="login-email"
              name="email"
              type="email"
              autoComplete="off"
              readOnly={!emailReady}
              onFocus={() => setEmailReady(true)}
              autoCapitalize="none"
              spellCheck={false}
              defaultValue={email}
              aria-invalid={Boolean(errors?.email)}
              aria-describedby={errors?.email ? "login-email-note" : undefined}
              className="ad-input !pl-11"
            />
          </div>
          {errors?.email && (
            <p id="login-email-note" role="alert" className="mt-1.5 text-[0.8rem] font-medium text-[#ff8f8f]">
              {errors.email}
            </p>
          )}
        </div>
        <PasswordField id="login-password" name="password" label="Password" autoComplete="new-password" readOnly={!passwordReady} onFocus={() => setPasswordReady(true)} error={errors?.password} icon={<LockKeyhole size={17} aria-hidden="true" />} />
        <Button type="submit" kind="primary" busy={busy} className="!min-h-12 w-full">
          {busy ? "Signing in…" : "Sign in"} {!busy && <ArrowRight size={17} />}
        </Button>
      </form>
    </motion.div>
  );
}
