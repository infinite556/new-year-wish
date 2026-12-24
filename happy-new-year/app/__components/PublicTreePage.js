"use client";

import { useCallback, useEffect, useState } from "react";
import TreeExperience from "./TreeExperience";
import { useAuth } from "./auth/AuthProvider";

const readResponse = async (response) => {
  const result = await response.json().catch(() => null);
  if (!result || typeof result !== "object") {
    throw new Error("The server returned an invalid response.");
  }
  return result;
};

const messageFrom = (result, fallback) =>
  typeof result.message === "string" ? result.message : fallback;

export default function PublicTreePage({ slug }) {
  const { status: authStatus, refresh } = useAuth();
  const [state, setState] = useState({ loading: true });

  const load = useCallback(async () => {
    if (authStatus === "loading") return;
    setState({ loading: true });

    try {
      const response = await fetch(
        `/api/trees/${encodeURIComponent(slug)}`,
        { cache: "no-store" },
      );
      const result = await readResponse(response);
      if (!response.ok || !result.data?.tree) {
        throw new Error(
          messageFrom(result, "This tree could not be found."),
        );
      }

      const { tree, messageCount, unlockAt } = result.data;
      let isUnlocked = result.data.isUnlocked;
      let owner = false;
      let messages = [];

      if (authStatus === "authenticated") {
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
              messageFrom(ownerResult, "Could not check tree ownership."),
            );
          }
          owner = ownerResult.data?.tree?.slug === slug;
        }

        if (owner && isUnlocked) {
          const wishesResponse = await fetch(
            `/api/trees/${encodeURIComponent(slug)}/wishes`,
            { cache: "no-store" },
          );
          if (wishesResponse.status === 401) {
            await refresh();
            return;
          }
          const wishesResult = await readResponse(wishesResponse);
          if (!wishesResponse.ok) {
            if (wishesResponse.status === 403) {
              isUnlocked = false;
            } else {
              throw new Error(
                messageFrom(wishesResult, "Could not load your wishes."),
              );
            }
          } else if (Array.isArray(wishesResult.data?.wishes)) {
            messages = wishesResult.data.wishes;
          } else {
            throw new Error("The server returned an invalid wishes list.");
          }
        }
      }

      setState({
        tree,
        count: messageCount,
        isUnlocked,
        unlockAt,
        messages,
        owner,
      });
    } catch (error) {
      setState({
        error:
          error instanceof Error
            ? error.message
            : "This tree could not be loaded. Please try again.",
      });
    }
  }, [authStatus, refresh, slug]);

  useEffect(() => {
    if (authStatus === "loading") return;
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [authStatus, load]);

  if (authStatus === "loading" || state.loading) {
    return (
      <main className="tree-loading" role="status" aria-live="polite">
        Preparing a little holiday magic…
      </main>
    );
  }
  if (state.error) {
    return (
      <main className="tree-loading">
        <p role="alert">{state.error}</p>
        <button type="button" onClick={() => void load()}>
          Try again
        </button>
      </main>
    );
  }
  return <TreeExperience {...state} onRefresh={load} />;
}
