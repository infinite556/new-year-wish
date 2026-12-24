import Link from "next/link";

export default function Home() {
  return (
    <main className="grid min-h-screen place-items-center px-5 py-16">
      <section className="relative mx-auto w-full max-w-5xl overflow-hidden rounded-[2rem] border border-white/80 bg-white/55 px-6 py-16 text-center shadow-2xl shadow-sky-950/10 backdrop-blur-md sm:px-12 sm:py-24">
        <div
          aria-hidden="true"
          className="absolute left-8 top-8 text-2xl text-sky-300 sm:left-14 sm:top-12"
        >
          ✦
        </div>
        <div
          aria-hidden="true"
          className="absolute bottom-10 right-8 text-3xl text-sky-300 sm:bottom-16 sm:right-14"
        >
          ❄
        </div>
        <p className="mb-5 text-xs font-bold uppercase tracking-[0.3em] text-sky-800 sm:text-sm">
          A little place for big wishes
        </p>
        <h1 className="mx-auto max-w-3xl text-5xl font-semibold leading-[1.05] tracking-tight text-slate-950 sm:text-7xl">
          Make this New Year
          <span className="mt-2 block text-sky-800">one to remember.</span>
        </h1>
        <p className="mx-auto mt-7 max-w-xl text-base leading-7 text-slate-600 sm:text-lg">
          Leave a heartfelt message on the tree, share a little hope, and carry
          the warmth of your people into the year ahead.
        </p>
        <div className="mt-10 flex flex-col justify-center gap-3 sm:flex-row">
          <Link
            href="/dashboard"
            className="rounded-xl bg-sky-950 px-7 py-3.5 text-sm font-semibold text-white shadow-lg shadow-sky-950/15 transition hover:-translate-y-0.5 hover:bg-sky-900"
          >
            Visit your tree
          </Link>
          <Link
            href="/login"
            className="rounded-xl border border-slate-300 bg-white/70 px-7 py-3.5 text-sm font-semibold text-slate-800 transition hover:border-sky-400 hover:bg-white"
          >
            Sign in
          </Link>
        </div>
        <p className="mt-12 text-sm text-slate-500">
          A fresh page. A kind word. A little more magic.
        </p>
      </section>
    </main>
  );
}
