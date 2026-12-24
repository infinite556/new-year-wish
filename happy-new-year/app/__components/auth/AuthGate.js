"use client";

import Link from "next/link";
import { useAuth } from "./AuthProvider";
import LoginCTA from "./LoginCTA";

function AuthStatus({ title, children }) {
  return (
    <main className="grid min-h-[50vh] place-items-center px-4 py-12">
      <section className="w-full max-w-lg rounded-3xl border border-white/80 bg-white/85 p-8 text-center shadow-xl backdrop-blur-xl">
        <h1 className="text-2xl font-semibold text-slate-950">{title}</h1>
        <div className="mt-4 text-slate-600">{children}</div>
      </section>
    </main>
  );
}

export default function AuthGate({
  children,
  redirectPath = "/tree/new",
  requireVerified = false,
}) {
  const auth = useAuth();

  if (auth.status === "loading") {
    return (
      <AuthStatus title="Checking your sign-in">
        <span className="mx-auto mt-3 block size-8 animate-spin rounded-full border-2 border-sky-200 border-t-sky-800" />
        <span className="sr-only">Checking your sign-in…</span>
      </AuthStatus>
    );
  }

  if (auth.status === "error") {
    return (
      <AuthStatus title="Could not check your sign-in">
        <p role="alert">{auth.error}</p>
        <button
          type="button"
          onClick={() => void auth.refresh()}
          className="mt-6 rounded-xl bg-sky-950 px-5 py-3 text-sm font-semibold text-white"
        >
          Retry
        </button>
      </AuthStatus>
    );
  }

  if (auth.status === "guest") {
    return (
      <AuthStatus title="Your tree is waiting for you">
        <p className="mb-6">Sign in to choose and create your own tree.</p>
        <LoginCTA redirectPath={redirectPath} />
      </AuthStatus>
    );
  }

  if (requireVerified && !auth.user?.emailVerified) {
    return (
      <AuthStatus title="Verify your email first">
        <p>
          Confirm your email address before creating a tree. We sent a
          verification link when you registered.
        </p>
        <Link
          href="/verify-email"
          className="mt-6 inline-flex rounded-xl bg-sky-950 px-5 py-3 text-sm font-semibold text-white"
        >
          Go to email verification
        </Link>
      </AuthStatus>
    );
  }

  return children;
}
