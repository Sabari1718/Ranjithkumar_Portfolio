"use client";

import { KeyRound, LogOut } from "lucide-react";
import { useActionState, useEffect, useState } from "react";
import { toast } from "sonner";
import { changePassword, signOutOthers, type PasswordState } from "@/app/admin/actions";
import { PasswordField } from "./PasswordField";
import { Button } from "./ui";

export function Security({ email, others }: { email: string; others: number }) {
  const [state, submit, busy] = useActionState<PasswordState, FormData>(changePassword, {});
  const [leaving, setLeaving] = useState(false);
  const { ok, message, errors } = state;
  useEffect(() => {
    if (state.message) toast[state.ok ? "success" : "error"](state.message);
  }, [state]);

  async function signOut() {
    setLeaving(true);
    const result = await signOutOthers().catch(() => ({ ok: false, message: "The server did not answer. Try again." }));
    setLeaving(false);
    toast[result.ok ? "success" : "error"](result.message);
  }

  return (
    <div className="space-y-5">
      <form action={submit} noValidate className="ad-panel space-y-5 p-5 sm:p-7">
        <h2 className="font-display text-lg font-semibold tracking-[-0.02em]">Change password</h2>
        {/* Lets password managers save the new password for the right account. */}
        <input type="text" name="username" autoComplete="username" defaultValue={email} readOnly hidden />
        <PasswordField id="password-current" name="current" label="Current password" autoComplete="current-password" error={errors?.current} />
        <PasswordField id="password-next" name="next" label="New password" autoComplete="new-password" error={errors?.next} hint="At least 12 characters." />
        <PasswordField id="password-repeat" name="repeat" label="New password again" autoComplete="new-password" error={errors?.repeat} />
        {message && (
          <p role="status" className={ok ? "font-medium text-accent" : "font-medium text-[#ff8f8f]"}>
            {message}
          </p>
        )}
        <Button type="submit" kind="primary" busy={busy}>
          {!busy && <KeyRound size={16} />} Change password
        </Button>
      </form>
      <section className="ad-panel p-5 sm:p-7">
        <h2 className="font-display text-lg font-semibold tracking-[-0.02em]">Signed-in browsers</h2>
        <p className="mt-2 text-muted">
          You are signed in as <span className="text-snow [overflow-wrap:anywhere]">{email}</span>. {others === 0 ? "No other browser is signed in." : `${others} other ${others === 1 ? "browser is" : "browsers are"} signed in too.`} Everyone is signed out after 8 hours.
        </p>
        {others > 0 && (
          <Button kind="danger" className="mt-5" onClick={signOut} busy={leaving}>
            {!leaving && <LogOut size={15} />} Sign out the others
          </Button>
        )}
      </section>
    </div>
  );
}
