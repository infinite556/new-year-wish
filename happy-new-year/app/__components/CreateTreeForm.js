"use client";

import Link from "next/link";
import { useState } from "react";

const initialValues = {
  displayName: "",
  slug: "",
  greetingMessage: "",
};

const createSlug = (value) =>
  value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

const normalizeSlugInput = (value) =>
  value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-/, "");

const fieldClass = (hasError) =>
  `w-full rounded-xl border bg-white/80 px-4 py-3 text-slate-900 outline-none transition placeholder:text-slate-400 ${
    hasError
      ? "border-rose-400 bg-rose-50/60 focus:border-rose-500 focus:ring-4 focus:ring-rose-100"
      : "border-slate-200 focus:border-sky-500 focus:ring-4 focus:ring-sky-100"
  }`;

function FieldError({ id, children }) {
  if (!children) return null;

  return (
    <span
      id={id}
      role="alert"
      className="text-xs font-medium leading-5 text-rose-700"
    >
      {children}
    </span>
  );
}

export default function CreateTreeForm({ onCreated, onUnauthorized }) {
  const [values, setValues] = useState(initialValues);
  const [slugEdited, setSlugEdited] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState("");
  const [needsVerification, setNeedsVerification] = useState(false);
  const [pending, setPending] = useState(false);

  const updateField = (name, value) => {
    setValues((current) => ({ ...current, [name]: value }));
    setFieldErrors((current) => {
      const next = { ...current };
      delete next[name];
      return next;
    });
    setError("");
    setNeedsVerification(false);
  };

  const handleDisplayNameChange = (value) => {
    setValues((current) => ({
      ...current,
      displayName: value,
      slug: slugEdited ? current.slug : createSlug(value),
    }));
    setFieldErrors((current) => {
      const next = { ...current };
      delete next.displayName;
      if (!slugEdited) delete next.slug;
      return next;
    });
    setError("");
    setNeedsVerification(false);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const errors = {};
    if (!values.displayName.trim()) {
      errors.displayName = "Enter a name for your tree.";
    } else if (values.displayName.trim().length > 50) {
      errors.displayName = "Tree names can be up to 50 characters.";
    }
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(values.slug)) {
      errors.slug = "Use lowercase letters, numbers, and single hyphens.";
    }
    if (values.greetingMessage.length > 300) {
      errors.greetingMessage = "Your greeting can be up to 300 characters.";
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setError("");
      return;
    }

    setFieldErrors({});
    setError("");
    setNeedsVerification(false);
    setPending(true);

    let response;
    try {
      response = await fetch("/api/owner/tree", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          displayName: values.displayName.trim(),
          slug: values.slug,
          greetingMessage: values.greetingMessage.trim(),
        }),
      });
    } catch {
      setError("Could not reach the tree service. Please try again.");
      setPending(false);
      return;
    }

    let result;
    try {
      result = await response.json();
    } catch {
      setError("The tree service returned an invalid response.");
      setPending(false);
      return;
    }

    if (!result || typeof result !== "object") {
      setError("The tree service returned an invalid response.");
      setPending(false);
      return;
    }

    if (response.status === 401) {
      onUnauthorized();
      setPending(false);
      return;
    }
    if (
      response.status === 409 &&
      typeof result.message === "string" &&
      result.message.toLowerCase().includes("already have a tree")
    ) {
      await onCreated();
      setPending(false);
      return;
    }
    if (!response.ok) {
      const message =
        typeof result.message === "string"
          ? result.message
          : "Could not create your tree. Please try again.";
      const normalizedMessage = message.toLowerCase();
      if (response.status === 403 && normalizedMessage.includes("verify your email")) {
        setNeedsVerification(true);
      } else if (normalizedMessage.includes("slug")) {
        setFieldErrors({ slug: message });
      } else if (normalizedMessage.includes("display name")) {
        setFieldErrors({ displayName: message });
      } else {
        setError(message);
      }
      setPending(false);
      return;
    }

    await onCreated();
    setPending(false);
  };

  return (
    <section className="w-full max-w-2xl rounded-3xl border border-white/80 bg-white/85 p-6 shadow-2xl shadow-sky-950/10 backdrop-blur-xl sm:p-9">
      <p className="mb-3 text-xs font-bold uppercase tracking-[0.22em] text-sky-700">
        Your New Year starts here
      </p>
      <h1 className="text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl">
        Create your memory tree
      </h1>
      <p className="mb-8 mt-3 leading-6 text-slate-600">
        Give your tree a name and a personal greeting. Friends can use its link
        to leave you a New Year wish.
      </p>

      <form onSubmit={handleSubmit} noValidate className="grid gap-5">
        <label
          htmlFor="tree-display-name"
          className={`grid gap-2 text-sm font-medium ${
            fieldErrors.displayName ? "text-rose-800" : "text-slate-700"
          }`}
        >
          Tree name
          <input
            id="tree-display-name"
            name="displayName"
            type="text"
            value={values.displayName}
            onChange={(event) => handleDisplayNameChange(event.target.value)}
            autoComplete="nickname"
            maxLength={50}
            aria-invalid={Boolean(fieldErrors.displayName)}
            aria-describedby={
              fieldErrors.displayName ? "tree-display-name-error" : undefined
            }
            placeholder="The Morgan family"
            className={fieldClass(Boolean(fieldErrors.displayName))}
          />
          <FieldError id="tree-display-name-error">
            {fieldErrors.displayName}
          </FieldError>
        </label>

        <label
          htmlFor="tree-slug"
          className={`grid gap-2 text-sm font-medium ${
            fieldErrors.slug ? "text-rose-800" : "text-slate-700"
          }`}
        >
          Your tree link
          <div
            className={`flex items-center overflow-hidden rounded-xl border focus-within:ring-4 ${
              fieldErrors.slug
                ? "border-rose-400 bg-rose-50/60 focus-within:border-rose-500 focus-within:ring-rose-100"
                : "border-slate-200 bg-white/80 focus-within:border-sky-500 focus-within:ring-sky-100"
            }`}
          >
            <span className="whitespace-nowrap border-r border-slate-200 px-3 py-3 text-sm text-slate-500">
              /tree/
            </span>
            <input
              id="tree-slug"
              name="slug"
              type="text"
              value={values.slug}
              onChange={(event) => {
                setSlugEdited(true);
                updateField("slug", normalizeSlugInput(event.target.value));
              }}
              autoComplete="off"
              maxLength={60}
              aria-invalid={Boolean(fieldErrors.slug)}
              aria-describedby={fieldErrors.slug ? "tree-slug-error" : undefined}
              placeholder="morgan-family"
              className="min-w-0 flex-1 bg-transparent px-3 py-3 text-slate-900 outline-none placeholder:text-slate-400"
            />
          </div>
          <FieldError id="tree-slug-error">{fieldErrors.slug}</FieldError>
          <span className="text-xs font-normal text-slate-500">
            This is the link you’ll share with friends.
          </span>
        </label>

        <label
          htmlFor="tree-greeting"
          className={`grid gap-2 text-sm font-medium ${
            fieldErrors.greetingMessage ? "text-rose-800" : "text-slate-700"
          }`}
        >
          Greeting (optional)
          <textarea
            id="tree-greeting"
            name="greetingMessage"
            value={values.greetingMessage}
            onChange={(event) =>
              updateField("greetingMessage", event.target.value)
            }
            maxLength={300}
            rows={4}
            aria-invalid={Boolean(fieldErrors.greetingMessage)}
            aria-describedby={
              fieldErrors.greetingMessage
                ? "tree-greeting-error"
                : "tree-greeting-count"
            }
            placeholder="Share a little note with everyone who visits..."
            className={fieldClass(Boolean(fieldErrors.greetingMessage))}
          />
          <FieldError id="tree-greeting-error">
            {fieldErrors.greetingMessage}
          </FieldError>
          <span
            id="tree-greeting-count"
            className="text-right text-xs font-normal text-slate-500"
          >
            {values.greetingMessage.length}/300
          </span>
        </label>

        {error && (
          <p
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm leading-6 text-rose-800"
          >
            {error}
          </p>
        )}
        {needsVerification && (
          <Link
            href="/verify-email"
            className="text-sm font-semibold text-sky-800 underline decoration-sky-300 underline-offset-4 hover:text-sky-950"
          >
            Go to email verification
          </Link>
        )}

        <button
          type="submit"
          disabled={pending}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-sky-950 px-5 py-3.5 text-sm font-semibold text-white shadow-lg shadow-sky-950/15 transition hover:-translate-y-0.5 hover:bg-sky-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700 disabled:cursor-wait disabled:opacity-70"
        >
          {pending ? "Planting your tree..." : "Create my tree"}
        </button>
      </form>
    </section>
  );
}
