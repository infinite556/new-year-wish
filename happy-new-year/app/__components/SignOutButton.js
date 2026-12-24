"use client";

import { useState } from "react";
import { useAuth } from "./auth/AuthProvider";

function SignOutButton({ compact = false, onSignedOut }) {
  const auth = useAuth();
  const [error, setError] = useState("");

  const signOut = async () => {
    setError("");
    try {
      const response = await fetch("/api/auth/logout", {
        method: "POST",
        cache: "no-store",
      });
      if (response.status === 401) {
        auth.markGuest();
        onSignedOut?.();
        return;
      }
      if (!response.ok) {
        throw new Error("Could not sign out. Please try again.");
      }
      setError("");
      auth.markGuest();
      onSignedOut?.();
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Could not sign out. Please try again.",
      );
    }
  };

  return (
    <div>
      <button
        type="button"
        onClick={signOut}
        className={
          compact
            ? "rounded-full border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-500 hover:bg-white"
            : "flex w-full items-center gap-4 px-5 py-3 font-semibold text-slate-700 transition-colors hover:bg-slate-100"
        }
      >
        <span>Sign out</span>
      </button>
      {error && <p role="alert" className="px-2 pt-2 text-sm text-rose-700">{error}</p>}
    </div>
  );
}

export default SignOutButton;
