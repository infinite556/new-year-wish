"use client";

import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { useFormStatus } from "react-dom";
import { useAuth } from "./auth/AuthProvider";
import {
  resendVerificationAction,
  verifyEmailAction,
} from "../__lib/actions";

function SubmitButton({ children, pendingText }) {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending}
      className="flex w-full items-center justify-center gap-2 rounded-xl bg-sky-950 px-5 py-3.5 text-sm font-semibold text-white shadow-lg shadow-sky-950/15 transition hover:-translate-y-0.5 hover:bg-sky-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700 disabled:cursor-wait disabled:opacity-70"
    >
      {pending ? pendingText : children}
    </button>
  );
}

function VerifyTokenForm({ token }) {
  const [state, formAction] = useActionState(verifyEmailAction, {});
  const {
    refresh: refreshAuth,
    status: authStatus,
    user: authUser,
  } = useAuth();

  useEffect(() => {
    if (!state?.success) return undefined;
    const timer = window.setTimeout(() => void refreshAuth(), 0);
    return () => window.clearTimeout(timer);
  }, [refreshAuth, state?.success]);

  if (state?.success) {
    const signedInAndVerified =
      authStatus === "authenticated" && authUser?.emailVerified;
    return (
      <div className="grid gap-5">
        <p
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm leading-6 text-emerald-800"
        >
          {signedInAndVerified
            ? "Your email is verified. Continue to your tree."
            : state.success}
        </p>
        <Link
          href={signedInAndVerified ? "/tree/new" : "/login"}
          className="flex w-full items-center justify-center rounded-xl bg-sky-950 px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-sky-900"
        >
          {signedInAndVerified ? "Continue to your tree" : "Continue to sign in"}
        </Link>
      </div>
    );
  }

  return (
    <form action={formAction} className="grid gap-5">
      <input type="hidden" name="token" value={token} />
      {state?.error && (
        <p
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm leading-6 text-rose-800"
        >
          {state.error}
        </p>
      )}
      <SubmitButton pendingText="Verifying your email...">
        Verify email address
      </SubmitButton>
      <Link
        href="/verify-email"
        className="text-center text-sm font-semibold text-sky-800 underline decoration-sky-300 underline-offset-4 hover:text-sky-950"
      >
        Request a new verification link
      </Link>
    </form>
  );
}

function ResendVerificationForm() {
  const [state, formAction] = useActionState(resendVerificationAction, {});
  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState("");
  const fieldError = emailError || state?.fieldErrors?.email;

  const handleSubmit = (event) => {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      event.preventDefault();
      setEmailError("Enter a valid email address.");
      return;
    }
    setEmailError("");
  };

  return (
    <form
      action={formAction}
      onSubmit={handleSubmit}
      noValidate
      className="grid gap-5"
    >
      <label
        htmlFor="verification-email"
        className={`grid gap-2 text-sm font-medium ${
          fieldError ? "text-rose-800" : "text-slate-700"
        }`}
      >
        Email address
        <input
          id="verification-email"
          name="email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
            setEmailError("");
          }}
          aria-invalid={Boolean(fieldError)}
          aria-describedby={
            fieldError ? "verification-email-error" : undefined
          }
          placeholder="you@example.com"
          className={`w-full rounded-xl border bg-white/80 px-4 py-3 text-slate-900 outline-none transition placeholder:text-slate-400 ${
            fieldError
              ? "border-rose-400 bg-rose-50/60 focus:border-rose-500 focus:ring-4 focus:ring-rose-100"
              : "border-slate-200 focus:border-sky-500 focus:ring-4 focus:ring-sky-100"
          }`}
        />
        {fieldError && (
          <span
            id="verification-email-error"
            role="alert"
            className="text-xs font-medium leading-5 text-rose-700"
          >
            {fieldError}
          </span>
        )}
      </label>
      {state?.success && (
        <p
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm leading-6 text-emerald-800"
        >
          {state.success}
        </p>
      )}
      {state?.error && (
        <p
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm leading-6 text-rose-800"
        >
          {state.error}
        </p>
      )}
      <SubmitButton pendingText="Sending email...">
        Resend verification email
      </SubmitButton>
    </form>
  );
}

export default function VerifyEmailPanel({ token }) {
  return (
    <main className="grid min-h-screen place-items-center px-4 py-12 sm:px-6">
      <section className="w-full max-w-md rounded-3xl border border-white/80 bg-white/85 p-6 shadow-2xl shadow-sky-950/10 backdrop-blur-xl sm:p-9">
        <p className="mb-3 text-xs font-bold uppercase tracking-[0.22em] text-sky-700">
          One last step
        </p>
        <h1 className="text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl">
          Verify your email
        </h1>
        {token ? (
          <>
            <p className="mb-7 mt-3 leading-6 text-slate-600">
              Confirm your email address to finish setting up your account and
              continue to your New Year tree.
            </p>
            <VerifyTokenForm token={token} />
          </>
        ) : (
          <>
            <p className="mb-7 mt-3 leading-6 text-slate-600">
              Check your inbox for the verification link. You’ll need to verify
              your email before continuing to create your tree. If it hasn’t
              arrived, request another link below.
            </p>
            <ResendVerificationForm />
          </>
        )}
      </section>
    </main>
  );
}
