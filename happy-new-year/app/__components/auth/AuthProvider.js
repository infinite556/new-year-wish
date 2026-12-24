"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const retriedGuestSession = useRef(false);
  const [auth, setAuth] = useState({
    status: "loading",
    user: null,
    error: null,
  });

  const refresh = useCallback(async () => {
    try {
      const response = await fetch("/api/auth/me", { cache: "no-store" });
      if (response.status === 401) {
        setAuth({ status: "guest", user: null, error: null });
        return "guest";
      }

      const result = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(
          result?.message || "Could not check your sign-in status.",
        );
      }
      if (!result?.data?.user || typeof result.data.user !== "object") {
        throw new Error("The authentication service returned an invalid response.");
      }

      setAuth({ status: "authenticated", user: result.data.user, error: null });
      return "authenticated";
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Could not check your sign-in status.";
      setAuth({ status: "error", user: null, error: message });
      return "error";
    }
  }, []);

  const markGuest = useCallback(() => {
    setAuth({ status: "guest", user: null, error: null });
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => void refresh(), 0);
    return () => window.clearTimeout(timer);
  }, [refresh]);

  // A cookie written by a server action can become visible just after the
  // first hydration request. Rechecking once prevents a fresh login from
  // briefly being treated as a guest until the user reloads the page.
  useEffect(() => {
    if (auth.status !== "guest" || retriedGuestSession.current) return undefined;
    retriedGuestSession.current = true;
    const timer = window.setTimeout(() => void refresh(), 350);
    return () => window.clearTimeout(timer);
  }, [auth.status, refresh]);

  return (
    <AuthContext.Provider value={{ ...auth, refresh, markGuest }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) {
    throw new Error("useAuth must be used within AuthProvider.");
  }
  return value;
}
