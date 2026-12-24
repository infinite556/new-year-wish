"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import TreeExperience from "../__components/TreeExperience";
import LoginCTA from "../__components/auth/LoginCTA";
import { useAuth } from "../__components/auth/AuthProvider";

const readApiResponse = async (response) => {
  let result;
  try {
    result = await response.json();
  } catch {
    throw new Error("The server returned an invalid response.");
  }
  if (!result || typeof result !== "object") {
    throw new Error("The server returned an invalid response.");
  }
  return result;
};

const getApiMessage = (result, fallback) =>
  typeof result.message === "string" ? result.message : fallback;

function DashboardState({ title, children }) {
  return (
    <main className="grid min-h-screen place-items-center px-4 py-12 sm:px-6">
      <section className="w-full max-w-xl rounded-3xl border border-white/80 bg-white/85 p-7 text-center shadow-2xl shadow-sky-950/10 backdrop-blur-xl sm:p-10">
        <p className="mb-3 text-xs font-bold uppercase tracking-[0.22em] text-sky-700">
          New Year Message Tree
        </p>
        <h1 className="text-3xl font-semibold tracking-tight text-slate-950">
          {title}
        </h1>
        <div className="mt-4 leading-6 text-slate-600">{children}</div>
      </section>
    </main>
  );
}

export default function DashboardPage() {
  const router = useRouter();
  const { status: authStatus } = useAuth();
  const [state, setState] = useState({ loading: true });

  const load = useCallback(async () => {
    setState({ loading: true });

    try {
      const treeResponse = await fetch("/api/owner/tree", {
        cache: "no-store",
      });
      if (treeResponse.status === 401) {
        setState({ unauthorized: true });
        return;
      }

      const treeResult = await readApiResponse(treeResponse);
      if (
        treeResponse.status === 404 &&
        treeResult.message === "You do not have a tree yet."
      ) {
        setState({ needsTree: true });
        return;
      }
      if (!treeResponse.ok) {
        throw new Error(
          getApiMessage(treeResult, "Could not load your tree."),
        );
      }
      if (!treeResult.data?.tree) {
        throw new Error("The server did not return your tree.");
      }

      const countResponse = await fetch("/api/owner/messages/count", {
        cache: "no-store",
      });
      if (countResponse.status === 401) {
        setState({ unauthorized: true });
        return;
      }
      const countResult = await readApiResponse(countResponse);
      if (!countResponse.ok) {
        throw new Error(
          getApiMessage(countResult, "Could not load your tree wishes."),
        );
      }
      if (!countResult.data || typeof countResult.data !== "object") {
        throw new Error("The server did not return your tree summary.");
      }

      let messages = [];
      if (countResult.data.isUnlocked) {
        const messagesResponse = await fetch("/api/owner/messages", {
          cache: "no-store",
        });
        if (messagesResponse.status === 401) {
          setState({ unauthorized: true });
          return;
        }
        const messagesResult = await readApiResponse(messagesResponse);
        if (!messagesResponse.ok) {
          throw new Error(
            getApiMessage(messagesResult, "Could not load your tree wishes."),
          );
        }
        if (!Array.isArray(messagesResult.data?.messages)) {
          throw new Error("The server did not return your tree wishes.");
        }
        messages = messagesResult.data.messages;
      }

      setState({
        tree: treeResult.data.tree,
        ...countResult.data,
        messages,
      });
    } catch (error) {
      setState({
        error:
          error instanceof Error
            ? error.message
            : "Could not load your tree. Please try again.",
      });
    }
  }, []);

  useEffect(() => {
    if (authStatus === "loading") return undefined;
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [authStatus, load]);

  useEffect(() => {
    if (state.needsTree) router.replace("/tree/new");
  }, [router, state.needsTree]);

  if (state.loading) {
    return (
      <DashboardState title="Waking up your tree">
        <span
          aria-hidden="true"
          className="mx-auto mt-3 block size-8 animate-spin rounded-full border-2 border-sky-200 border-t-sky-800"
        />
        <span className="sr-only">Loading your tree…</span>
      </DashboardState>
    );
  }

  if (state.unauthorized) {
    return (
      <DashboardState title="Your tree is waiting for you">
        <p>Sign in to see your tree or start one of your own.</p>
        <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
          <LoginCTA
            redirectPath="/dashboard"
            title="Sign in"
          />
          <Link
            href="/register"
            className="rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-800 transition hover:border-sky-400"
          >
            Create an account
          </Link>
        </div>
      </DashboardState>
    );
  }

  if (state.error) {
    return (
      <DashboardState title="We couldn’t load your tree">
        <p role="alert">{state.error}</p>
        <button
          type="button"
          onClick={load}
          className="mt-7 rounded-xl bg-sky-950 px-6 py-3 text-sm font-semibold text-white transition hover:bg-sky-900"
        >
          Try again
        </button>
      </DashboardState>
    );
  }

  if (state.needsTree) {
    return <DashboardState title="Opening tree selection">Choose your tree to get started…</DashboardState>;
  }

  return <TreeExperience {...state} owner onRefresh={load} />;
}
