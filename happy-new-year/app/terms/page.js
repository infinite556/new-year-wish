import Link from "next/link";

export const metadata = {
  title: "Terms of Service | New Year Wish",
  description: "Terms for using the New Year Wish platform.",
};

export default function TermsPage() {
  return (
    <main className="policy-page">
      <article className="policy-card">
        <Link href="/" className="policy-brand">New Year Wish ✦</Link>
        <p className="policy-eyebrow">Terms of Service</p>
        <h1>Use the tree kindly.</h1>
        <p className="policy-updated">Last updated: December 24, 2026</p>
        <section><h2>Using New Year Wish</h2><p>New Year Wish lets people create a personal wish tree and share a public link so friends can leave messages. By using the service, you agree to use it lawfully and respectfully.</p></section>
        <section><h2>Your content</h2><p>You are responsible for the wishes and information you submit. Do not submit unlawful, harmful, abusive, deceptive, or infringing content, and do not use another person&apos;s information without permission.</p></section>
        <section><h2>Accounts and access</h2><p>Keep your account credentials secure. We may suspend access when we reasonably believe an account or message is being used to harm the service or other people.</p></section>
        <section><h2>Availability</h2><p>The service is provided as available. Features may change, be interrupted, or be removed as the project evolves.</p></section>
        <section><h2>Contact</h2><p>Questions about these terms can be sent to <a href="mailto:androehap.90@gmail.com">androehap.90@gmail.com</a>.</p></section>
        <footer><Link href="/privacy">Privacy Policy</Link></footer>
      </article>
    </main>
  );
}
