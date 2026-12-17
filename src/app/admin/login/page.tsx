import type { Metadata } from "next";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Sign in" };

export default function Login() {
  return (
    <main id="main" className="grid min-h-svh place-items-center px-4 py-10">
      <div className="w-full max-w-[25rem]">
        <p className="mb-6 flex items-baseline gap-2.5">
          <span className="font-display text-2xl font-black tracking-tighter">
            RK<span className="text-accent">.</span>
          </span>
          <span className="font-medium text-muted">Admin studio</span>
        </p>
        <LoginForm />
        <p className="mt-6 text-center">
          <a href="/home" className="link-underline pb-0.5 text-muted hover:text-snow">
            Back to the portfolio
          </a>
        </p>
      </div>
    </main>
  );
}
