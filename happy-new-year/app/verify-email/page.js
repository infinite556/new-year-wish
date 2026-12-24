import { Suspense } from "react";
import VerifyEmailPanel from "../__components/VerifyEmailPanel";

export const metadata = {
  title: "Verify your email | New Year Message Tree",
};

async function VerificationPageContent({ searchParams }) {
  const { token } = await searchParams;
  return <VerifyEmailPanel token={typeof token === "string" ? token : null} />;
}

function VerificationPageFallback() {
  return (
    <main className="grid min-h-screen place-items-center px-4 py-12 sm:px-6">
      <div className="w-full max-w-md rounded-3xl border border-white/80 bg-white/85 p-8 text-center text-slate-600 shadow-2xl shadow-sky-950/10 backdrop-blur-xl">
        Loading your verification link...
      </div>
    </main>
  );
}

export default function VerifyEmailPage({ searchParams }) {
  return (
    <Suspense fallback={<VerificationPageFallback />}>
      <VerificationPageContent searchParams={searchParams} />
    </Suspense>
  );
}
