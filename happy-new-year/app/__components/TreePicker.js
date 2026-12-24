"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "./auth/AuthProvider";
import LoginCTA from "./auth/LoginCTA";
import ChristmasTree from "./ChristmasTree";

const readResponse = async (response) => {
  const result = await response.json().catch(() => null);
  if (!result || typeof result !== "object") {
    throw new Error("The server returned an invalid response.");
  }
  return result;
};

const apiMessage = (result, fallback) =>
  typeof result.message === "string" ? result.message : fallback;

export default function TreePicker() {
  const {
    status: authStatus,
    user,
    error: authError,
    refresh,
  } = useAuth();
  const router = useRouter();
  const [catalog, setCatalog] = useState([]);
  const [selectedId, setSelectedId] = useState("");
  const [title, setTitle] = useState("");
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState(false);
  const [checkingVerification, setCheckingVerification] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const refreshOnFocus = () => void refresh();
    window.addEventListener("focus", refreshOnFocus);
    return () => window.removeEventListener("focus", refreshOnFocus);
  }, [refresh]);

  const loadCatalog = useCallback(async () => {
    if (authStatus !== "authenticated" || !user?.emailVerified) return;
    setLoading(true);
    setError("");

    try {
      const ownerResponse = await fetch("/api/owner/tree", {
        cache: "no-store",
      });
      if (ownerResponse.status === 401) {
        await refresh();
        return;
      }
      if (ownerResponse.status !== 404) {
        const ownerResult = await readResponse(ownerResponse);
        if (!ownerResponse.ok) {
          throw new Error(
            apiMessage(ownerResult, "Could not check your existing tree."),
          );
        }
        const slug = ownerResult.data?.tree?.slug;
        if (slug) {
          router.replace(`/t/${encodeURIComponent(slug)}`);
          return;
        }
      }

      const response = await fetch("/api/trees/catalog", {
        cache: "no-store",
      });
      const result = await readResponse(response);
      if (!response.ok || !Array.isArray(result.data?.trees)) {
        throw new Error(apiMessage(result, "Could not load the tree choices."));
      }
      const available = result.data.trees.filter(
        (tree) => tree.available && tree.modelUrl,
      );
      if (available.length === 0) {
        throw new Error("There are no available tree models right now.");
      }
      setCatalog(available);
      setSelectedId((current) =>
        available.some((tree) => tree.id === current)
          ? current
          : available[0].id,
      );
      setTitle(user.name ? `${user.name}'s tree` : "My New Year tree");
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "Could not load the tree choices. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }, [authStatus, refresh, router, user]);

  useEffect(() => {
    if (authStatus === "authenticated" && user?.emailVerified) {
      const timer = window.setTimeout(() => void loadCatalog(), 0);
      return () => window.clearTimeout(timer);
    }
    return undefined;
  }, [authStatus, user?.emailVerified, loadCatalog]);

  const createTree = async (event) => {
    event.preventDefault();
    if (pending || authStatus !== "authenticated" || !user?.emailVerified) {
      return;
    }
    if (!selectedId) {
      setError("Choose a tree before continuing.");
      return;
    }

    setPending(true);
    setError("");
    try {
      const response = await fetch("/api/trees", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ treeId: selectedId, title }),
      });
      const result = await readResponse(response);
      if (response.status === 401) {
        await refresh();
        return;
      }
      if (!response.ok) {
        throw new Error(apiMessage(result, "Could not create your tree."));
      }
      const slug = result.data?.tree?.slug;
      if (!slug) {
        throw new Error("The server did not return your tree link.");
      }
      router.replace(`/t/${encodeURIComponent(slug)}`);
    } catch (createError) {
      setError(
        createError instanceof Error
          ? createError.message
          : "Could not create your tree. Please try again.",
      );
    } finally {
      setPending(false);
    }
  };

  const checkVerification = async () => {
    setCheckingVerification(true);
    try {
      await refresh();
    } finally {
      setCheckingVerification(false);
    }
  };

  if (authStatus === "error") {
    return (
      <main className="grid min-h-screen place-items-center px-4 py-12">
        <section className="max-w-lg rounded-3xl bg-white/90 p-8 text-center shadow-xl">
          <p role="alert">{authError}</p>
          <button
            type="button"
            className="mt-5 rounded-xl bg-sky-950 px-5 py-3 text-white"
            onClick={() => void refresh()}
          >
            Retry
          </button>
        </section>
      </main>
    );
  }

  if (authStatus === "loading") {
    return (
      <main className="grid min-h-screen place-items-center px-4 py-12">
        <p role="status" className="animate-pulse text-slate-700">
          Preparing your tree choices…
        </p>
      </main>
    );
  }

  if (authStatus === "guest") {
    return (
      <main className="grid min-h-screen place-items-center px-4 py-12">
        <section className="max-w-lg rounded-3xl bg-white/90 p-8 text-center shadow-xl">
          <h1 className="text-3xl font-semibold">Choose your Christmas tree</h1>
          <p className="my-4 text-slate-600">
            Sign in to create and decorate your own wish tree.
          </p>
          <LoginCTA redirectPath="/tree/new" title="Sign in to choose your tree" />
        </section>
      </main>
    );
  }

  if (!user?.emailVerified) {
    return (
      <main className="grid min-h-screen place-items-center px-4 py-12">
        <section className="max-w-lg rounded-3xl bg-white/90 p-8 text-center shadow-xl">
          <h1 className="text-3xl font-semibold">Verify your email first</h1>
          <p className="my-4 text-slate-600">
            Confirm your email address before creating a tree.
          </p>
          <Link
            href="/verify-email"
            className="inline-flex rounded-xl bg-sky-950 px-5 py-3 font-semibold text-white"
          >
            Verify email
          </Link>
          <button
            type="button"
            onClick={() => void checkVerification()}
            disabled={checkingVerification}
            className="mt-4 inline-flex rounded-xl border border-sky-800 px-5 py-3 font-semibold text-sky-900 transition hover:bg-sky-50 disabled:cursor-wait disabled:opacity-60"
          >
            {checkingVerification
              ? "Checking verification..."
              : "I’ve verified — check again"}
          </button>
        </section>
      </main>
    );
  }

  if (loading) {
    return (
      <main className="grid min-h-screen place-items-center px-4 py-12">
        <p role="status" className="animate-pulse text-slate-700">
          Preparing your tree choices…
        </p>
      </main>
    );
  }

  return (
    <main className="min-h-screen px-4 py-10 sm:px-8">
      <section className="mx-auto max-w-6xl">
        <p className="text-xs font-bold uppercase tracking-[0.22em] text-sky-700">
          New Year Message Tree
        </p>
        <h1 className="mt-3 text-4xl font-semibold tracking-tight text-slate-950">
          Choose your tree
        </h1>
        <p className="mt-3 max-w-2xl text-slate-600">
          Select the tree that will hold your wishes. Preview a tree before you
          choose it.
        </p>

        {error && (
          <p
            role="alert"
            className="mt-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
          >
            {error}
          </p>
        )}

        <form onSubmit={createTree}>
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {catalog.map((tree) => {
              const isSelected = selectedId === tree.id;
              return (
                <article
                  key={tree.id}
                  className={`overflow-hidden rounded-3xl border bg-white/90 shadow-lg transition ${
                    isSelected
                      ? "border-sky-700 ring-2 ring-sky-700/20"
                      : "border-white/80"
                  }`}
                >
                  <button
                    type="button"
                    className="block w-full text-left"
                    onClick={() => setSelectedId(tree.id)}
                    aria-pressed={isSelected}
                  >
                    <div
                      role="img"
                      aria-label={`${tree.name} tree preview`}
                      className={`h-64 overflow-hidden bg-slate-100 ${
                        tree.preview ? "bg-cover bg-center" : "bg-sky-50"
                      }`}
                      style={
                        tree.preview
                          ? { backgroundImage: `url("${tree.preview}")` }
                          : undefined
                      }
                    >
                      {!tree.preview && (
                        <ChristmasTree
                          count={0}
                          modelUrl={tree.modelUrl}
                          treeConfig={tree}
                        />
                      )}
                    </div>
                    <div className="p-5">
                      <h2 className="text-xl font-semibold text-slate-950">
                        {tree.name}
                      </h2>
                      <p className="mt-2 text-sm leading-6 text-slate-600">
                        {tree.credit}
                      </p>
                      <span className="mt-3 inline-block text-xs font-medium text-slate-500">
                        {tree.license}
                      </span>
                    </div>
                  </button>
                  <button
                    type="button"
                    className="mx-5 mb-5 rounded-full border border-sky-800 px-5 py-2 text-sm font-semibold text-sky-900 transition hover:bg-sky-50"
                    onClick={() => setSelectedId(tree.id)}
                    aria-pressed={isSelected}
                  >
                    {isSelected ? "Selected" : "Select"}
                  </button>
                </article>
              );
            })}
          </div>

          <label className="mt-8 grid max-w-xl gap-2 text-sm font-medium text-slate-700">
            Tree title
            <input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              maxLength={50}
              minLength={2}
              required
              className="rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-900 outline-none focus:border-sky-700 focus:ring-4 focus:ring-sky-100"
            />
          </label>

          <button
            type="submit"
            disabled={pending || !selectedId}
            className="mt-6 rounded-full bg-sky-950 px-7 py-3.5 font-semibold text-white shadow-lg transition hover:bg-sky-900 disabled:cursor-wait disabled:opacity-60"
          >
            {pending ? "Creating your tree…" : "Create my tree"}
          </button>
        </form>
      </section>
    </main>
  );
}
