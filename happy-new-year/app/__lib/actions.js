"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { authApiUrl } from "./auth-config";
import { safeLocalRedirect } from "./redirects";

const formValue = (formData, name) => {
  const value = formData.get(name);
  return typeof value === "string" ? value.trim() : "";
};

const passwordValue = (formData, name) => {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
};

const validatePassword = (password) =>
  password.length >= 8 &&
  /[a-z]/.test(password) &&
  /[A-Z]/.test(password) &&
  /\d/.test(password) &&
  /[^A-Za-z0-9]/.test(password);

const getApiFieldErrors = (path, message) => {
  const normalizedMessage = message.toLowerCase();

  if (path === "login" && normalizedMessage.includes("incorrect email or password")) {
    return {
      email: "Check your email and password.",
      password: "Check your email and password.",
    };
  }
  if (
    normalizedMessage.includes("password confirm") ||
    normalizedMessage.includes("passwords are not the same")
  ) {
    return { passwordConfirm: message };
  }
  if (normalizedMessage.includes("password")) {
    return { password: message };
  }
  if (normalizedMessage.includes("email") || normalizedMessage.includes("duplicate")) {
    return { email: message };
  }
  if (normalizedMessage.includes("name")) {
    return { name: message };
  }
  return null;
};

const saveAuthCookies = async (response) => {
  const setCookieHeaders = response.headers.getSetCookie();
  if (setCookieHeaders.length === 0) return false;

  const cookieStore = await cookies();
  for (const header of setCookieHeaders) {
    const [cookie, ...attributes] = header.split(";");
    const separator = cookie.indexOf("=");
    if (separator <= 0) return false;

    const name = cookie.slice(0, separator).trim();
    const value = cookie.slice(separator + 1).trim();
    const options = {};

    for (const attribute of attributes) {
      const [rawName, ...rawValue] = attribute.trim().split("=");
      const key = rawName.toLowerCase();
      const optionValue = rawValue.join("=").trim();
      if (key === "path" || key === "domain") options[key] = optionValue;
      if (key === "max-age") options.maxAge = Number(optionValue);
      if (key === "expires") options.expires = new Date(optionValue);
      if (key === "secure") options.secure = true;
      if (key === "httponly") options.httpOnly = true;
      if (key === "samesite") options.sameSite = optionValue.toLowerCase();
    }

    cookieStore.set(name, value, options);
  }

  return true;
};

const postAuthJson = async (path, body, serviceName = "authentication") => {
  let response;
  try {
    response = await fetch(authApiUrl(path), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
    });
  } catch {
    return {
      error: `Could not reach the ${serviceName} service. Please try again.`,
    };
  }

  let result;
  try {
    result = await response.json();
  } catch {
    return {
      error: `The ${serviceName} service returned an invalid response.`,
    };
  }

  if (!result || typeof result !== "object") {
    return {
      error: `The ${serviceName} service returned an invalid response.`,
    };
  }

  return { response, result };
};

const authenticate = async (path, body, successPath = "/dashboard") => {
  const apiResult = await postAuthJson(path, body);
  if ("error" in apiResult) return apiResult;
  const { response, result } = apiResult;

  if (!response.ok) {
    const message =
      typeof result.message === "string"
        ? result.message
        : "Authentication failed. Please try again.";
    const fieldErrors = getApiFieldErrors(path, message);
    return fieldErrors ? { fieldErrors } : { error: message };
  }

  if (!(await saveAuthCookies(response))) {
    return {
      error:
        "Your session could not be saved. Please sign in again to continue.",
    };
  }

  redirect(successPath);
};

export async function signInAction(previousState, formData) {
  void previousState;
  const email = formValue(formData, "email").toLowerCase();
  const password = passwordValue(formData, "password");

  const fieldErrors = {};
  if (!email) fieldErrors.email = "Enter your email address.";
  if (!password) fieldErrors.password = "Enter your password.";
  if (Object.keys(fieldErrors).length > 0) {
    return { fieldErrors };
  }

  return authenticate(
    "login",
    { email, password },
    safeLocalRedirect(formValue(formData, "redirect")),
  );
}

export async function registerAction(previousState, formData) {
  void previousState;
  const name = formValue(formData, "name");
  const email = formValue(formData, "email").toLowerCase();
  const phone = formValue(formData, "phone");
  const password = passwordValue(formData, "password");
  const passwordConfirm = passwordValue(formData, "passwordConfirm");

  if (name.length < 2) {
    return {
      fieldErrors: { name: "Your name must be at least 2 characters long." },
    };
  }
  if (!email) {
    return { fieldErrors: { email: "Enter your email address to continue." } };
  }
  if (!validatePassword(password)) {
    return {
      fieldErrors: {
        password:
          "Use at least 8 characters with an uppercase letter, lowercase letter, number, and symbol.",
      },
    };
  }
  if (password !== passwordConfirm) {
    return { fieldErrors: { passwordConfirm: "Your passwords do not match." } };
  }

  return authenticate(
    "register",
    { name, email, phone, password, passwordConfirm },
    "/verify-email",
  );
}

export async function verifyEmailAction(previousState, formData) {
  void previousState;
  const token = passwordValue(formData, "token");
  if (token.length < 40) {
    return { error: "This verification link is invalid or has expired." };
  }

  const apiResult = await postAuthJson(
    "verify-email",
    { token },
    "verification",
  );
  if ("error" in apiResult) return apiResult;
  const { response, result } = apiResult;

  if (!response.ok) {
    return {
      error:
        typeof result.message === "string"
          ? result.message
          : "Email verification failed. Please request a new link.",
    };
  }

  return {
    success:
      "Your email is verified. Sign in to continue setting up your tree.",
  };
}

export async function resendVerificationAction(previousState, formData) {
  void previousState;
  const email = formValue(formData, "email").toLowerCase();
  if (!email) {
    return { fieldErrors: { email: "Enter your email address." } };
  }

  const apiResult = await postAuthJson(
    "resend-verification",
    { email },
    "verification",
  );
  if ("error" in apiResult) return apiResult;
  const { response, result } = apiResult;

  if (!response.ok) {
    return {
      error:
        typeof result.message === "string"
          ? result.message
          : "Could not request a verification email. Please try again.",
    };
  }

  return {
    success:
      typeof result.message === "string"
        ? result.message
        : "If the account is eligible, a new verification email will arrive shortly.",
  };
}
