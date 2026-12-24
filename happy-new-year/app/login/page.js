import { Suspense } from "react";
import { signInAction } from "../__lib/actions";
import AuthForm from "../__components/AuthForm";
import { safeLocalRedirect } from "../__lib/redirects";

export const metadata = {
  title: "Sign in | New Year Message Tree",
};

async function LoginContent({ searchParams }) {
  const search = await searchParams;
  const redirectPath = safeLocalRedirect(search?.redirect);
  const googleHref = `/api/auth/google?redirect=${encodeURIComponent(redirectPath)}`;

  return (
    <main className="grid min-h-screen place-items-center px-4 py-12 sm:px-6">
      <div className="w-full max-w-md">
        <AuthForm
          mode="login"
          action={signInAction}
          googleHref={googleHref}
          redirectPath={redirectPath}
        />
      </div>
    </main>
  );
}

export default function LoginPage({ searchParams }) {
  return (
    <Suspense
      fallback={
        <main className="grid min-h-screen place-items-center px-4 py-12">
          <p role="status">Preparing sign in…</p>
        </main>
      }
    >
      <LoginContent searchParams={searchParams} />
    </Suspense>
  );
}
