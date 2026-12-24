"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

export default function LoginCTA({
  redirectPath = "/tree",
  title = "Sign in to create your tree",
}) {
  const [language, setLanguage] = useState("en");
  const href = `/login?redirect=${encodeURIComponent(redirectPath)}`;

  useEffect(() => {
    const locale = navigator.language.toLowerCase();
    if (locale.startsWith("ar")) setLanguage("ar");
  }, []);

  return (
    <Link
      href={href}
      dir={language === "ar" ? "rtl" : "ltr"}
      className="inline-flex min-h-12 items-center justify-center rounded-full bg-sky-950 px-6 py-3 text-center text-sm font-semibold text-white shadow-lg shadow-sky-950/15 transition hover:-translate-y-0.5 hover:bg-sky-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700"
    >
      {language === "ar" ? "سجل دخول علشان تعمل شجرتك" : title}
    </Link>
  );
}
