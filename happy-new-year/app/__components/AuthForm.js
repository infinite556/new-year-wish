"use client";

import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { useFormStatus } from "react-dom";

const initialValues = {
  name: "",
  phone: "",
  email: "",
  password: "",
  passwordConfirm: "",
};

function validateForm(values, isRegister) {
  const errors = {};

  if (isRegister && values.name.trim().length < 2) {
    errors.name = "Enter a name with at least 2 characters.";
  }
  if (!values.email.trim()) {
    errors.email = "Enter your email address.";
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) {
    errors.email = "Enter a valid email address.";
  }
  if (!values.password) {
    errors.password = "Enter your password.";
  } else if (
    isRegister &&
    !(
      values.password.length >= 8 &&
      /[a-z]/.test(values.password) &&
      /[A-Z]/.test(values.password) &&
      /\d/.test(values.password) &&
      /[^A-Za-z0-9]/.test(values.password)
    )
  ) {
    errors.password =
      "Use 8+ characters with uppercase, lowercase, a number, and a symbol.";
  }
  if (isRegister && !values.passwordConfirm) {
    errors.passwordConfirm = "Confirm your password.";
  } else if (
    isRegister &&
    values.password !== values.passwordConfirm
  ) {
    errors.passwordConfirm = "Your passwords do not match.";
  }

  return errors;
}

function AuthSubmitButton({ isRegister }) {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending}
      className="group flex w-full items-center justify-center gap-2 rounded-xl bg-sky-950 px-5 py-3.5 text-sm font-semibold text-white shadow-lg shadow-sky-950/15 transition hover:-translate-y-0.5 hover:bg-sky-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700 disabled:cursor-wait disabled:opacity-70"
    >
      {pending
        ? isRegister
          ? "Creating your account..."
          : "Signing you in..."
        : isRegister
          ? "Create your account"
          : "Sign in"}
      {!pending && <span aria-hidden="true">→</span>}
    </button>
  );
}

function Field({ label, name, error, value, onChange, ...props }) {
  return (
    <label
      htmlFor={name}
      className={`grid gap-2 text-sm font-medium ${
        error ? "text-rose-800" : "text-slate-700"
      }`}
    >
      {label}
      <input
        id={name}
        name={name}
        value={value}
        onChange={onChange}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${name}-error` : undefined}
        className={`w-full rounded-xl border bg-white/80 px-4 py-3 text-slate-900 outline-none transition placeholder:text-slate-400 ${
          error
            ? "border-rose-400 bg-rose-50/60 focus:border-rose-500 focus:ring-4 focus:ring-rose-100"
            : "border-slate-200 focus:border-sky-500 focus:ring-4 focus:ring-sky-100"
        }`}
        {...props}
      />
      {error && (
        <span
          id={`${name}-error`}
          role="alert"
          className="text-xs font-medium leading-5 text-rose-700"
        >
          {error}
        </span>
      )}
    </label>
  );
}

export default function AuthForm({
  mode,
  action,
  googleHref,
  redirectPath = "/dashboard",
}) {
  const isRegister = mode === "register";
  const [state, formAction] = useActionState(action, {});
  const [values, setValues] = useState(initialValues);
  const [clientErrors, setClientErrors] = useState({});
  const [dismissedErrors, setDismissedErrors] = useState({});

  useEffect(() => {
    const firstInvalidField = Object.keys(state?.fieldErrors || {})[0];
    if (firstInvalidField) {
      document.getElementById(firstInvalidField)?.focus();
    }
  }, [state]);

  const handleFieldChange = (name, value) => {
    setValues((current) => ({ ...current, [name]: value }));
    setClientErrors((current) => {
      const next = { ...current };
      delete next[name];
      return next;
    });
    setDismissedErrors((current) => ({ ...current, [name]: true }));
  };

  const handleSubmit = (event) => {
    const errors = validateForm(values, isRegister);
    if (Object.keys(errors).length > 0) {
      event.preventDefault();
      setClientErrors(errors);
      setDismissedErrors({});
      event.currentTarget
        .querySelector(`input[name="${Object.keys(errors)[0]}"]`)
        ?.focus();
      return;
    }

    setClientErrors({});
    setDismissedErrors({});
  };

  const fieldError = (name) =>
    clientErrors[name] ||
    (!dismissedErrors[name] ? state?.fieldErrors?.[name] : undefined);

  const handleEnterNavigation = (event) => {
    if (
      event.key !== "Enter" ||
      event.nativeEvent.isComposing ||
      !(event.target instanceof HTMLInputElement)
    ) {
      return;
    }

    const inputs = Array.from(
      event.currentTarget.querySelectorAll("input:not([disabled])"),
    );
    const currentIndex = inputs.indexOf(event.target);
    if (currentIndex >= 0 && currentIndex < inputs.length - 1) {
      event.preventDefault();
      inputs[currentIndex + 1].focus();
    }
  };

  return (
    <section className="w-full max-w-md rounded-3xl border border-white/80 bg-white/85 p-6 shadow-2xl shadow-sky-950/10 backdrop-blur-xl sm:p-9">
      <div className="mb-8">
        <p className="mb-3 text-xs font-bold uppercase tracking-[0.22em] text-sky-700">
          A little new-year magic
        </p>
        <h1 className="text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl">
          {isRegister ? "Plant your first note" : "Welcome back"}
        </h1>
        <p className="mt-3 leading-6 text-slate-600">
          {isRegister
            ? "Join the tree and leave a heartfelt message for someone you love."
            : "Your New Year tree and the messages you treasure are waiting."}
        </p>
      </div>

      <form
        action={formAction}
        onSubmit={handleSubmit}
        onKeyDown={handleEnterNavigation}
        noValidate
        className="grid gap-5"
      >
        {!isRegister && (
          <input type="hidden" name="redirect" value={redirectPath} />
        )}
        {isRegister && (
          <>
            <Field
              label="Your name"
              name="name"
              error={fieldError("name")}
              value={values.name}
              onChange={(event) =>
                handleFieldChange("name", event.target.value)
              }
              type="text"
              placeholder="Alex Morgan"
              autoComplete="name"
              minLength={2}
              autoFocus
              required
            />
            <Field
              label="Phone number (optional)"
              name="phone"
              value={values.phone}
              onChange={(event) =>
                handleFieldChange("phone", event.target.value)
              }
              type="tel"
              placeholder="+1 555 0100"
              autoComplete="tel"
            />
          </>
        )}
        <Field
          label="Email address"
          name="email"
          error={fieldError("email")}
          value={values.email}
          onChange={(event) =>
            handleFieldChange("email", event.target.value)
          }
          type="email"
          placeholder="you@example.com"
          autoComplete="email"
          autoFocus={!isRegister}
          required
        />
        <Field
          label="Password"
          name="password"
          error={fieldError("password")}
          value={values.password}
          onChange={(event) =>
            handleFieldChange("password", event.target.value)
          }
          type="password"
          placeholder={isRegister ? "At least 8 characters" : "Your password"}
          autoComplete={isRegister ? "new-password" : "current-password"}
          minLength={isRegister ? 8 : undefined}
          required
        />
        {isRegister && (
          <Field
            label="Confirm password"
            name="passwordConfirm"
            error={fieldError("passwordConfirm")}
            value={values.passwordConfirm}
            onChange={(event) =>
              handleFieldChange("passwordConfirm", event.target.value)
            }
            type="password"
            placeholder="Type your password again"
            autoComplete="new-password"
            minLength={8}
            required
          />
        )}

        {state?.error && (
          <p
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm leading-5 text-rose-800"
          >
            {state.error}
          </p>
        )}

        <AuthSubmitButton isRegister={isRegister} />
      </form>

      {googleHref && (
        <>
          <div className="my-6 flex items-center gap-4 text-xs font-medium uppercase tracking-wider text-slate-400">
            <span className="h-px flex-1 bg-slate-200" />
            or
            <span className="h-px flex-1 bg-slate-200" />
          </div>

          <a
            href={googleHref}
            className="flex w-full items-center justify-center gap-3 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700"
          >
            <span
              aria-hidden="true"
              className="grid size-5 place-items-center rounded-full border border-slate-200 text-xs font-bold text-sky-800"
            >
              G
            </span>
            Continue with Google
          </a>
        </>
      )}

      <p className="mt-7 text-center text-sm text-slate-600">
        {isRegister ? "Already have an account?" : "New to the message tree?"}{" "}
        <Link
          href={isRegister ? "/login" : "/register"}
          className="font-semibold text-sky-800 underline decoration-sky-300 underline-offset-4 hover:text-sky-950"
        >
          {isRegister ? "Sign in" : "Create an account"}
        </Link>
      </p>
    </section>
  );
}
