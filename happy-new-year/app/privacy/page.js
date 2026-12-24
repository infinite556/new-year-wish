import Link from "next/link";

export const metadata = {
  title: "Privacy Policy | New Year Wish",
  description: "How New Year Wish handles account and message information.",
};

export default function PrivacyPage() {
  return (
    <main className="policy-page">
      <article className="policy-card">
        <Link href="/" className="policy-brand">New Year Wish ✦</Link>
        <p className="policy-eyebrow">Privacy Policy</p>
        <h1>Your wishes are personal.</h1>
        <p className="policy-updated">Last updated: December 24, 2026</p>
        <section><h2>Information we collect</h2><p>When you create an account, we collect the information you provide, such as your name, email address, optional phone number, and a securely hashed password. When you sign in with Google, we receive your Google account identifier, name, and verified email address.</p><p>We also store the tree details and wishes you create or submit, including message content and an optional sender name.</p></section>
        <section><h2>How we use information</h2><p>We use this information to create and secure your account, display your tree, deliver the features you request, and allow the owner of a tree to view wishes when they become available.</p></section>
        <section><h2>Message privacy</h2><p>Wishes are not shown publicly. A tree owner can view received message content only after the platform&apos;s reveal date. Anonymous wishes do not display the sender&apos;s name to the tree owner.</p></section>
        <section><h2>Google Sign-In</h2><p>Google Sign-In is used only to authenticate you. We request basic profile and email information and do not receive or store your Google password.</p></section>
        <section><h2>Security and retention</h2><p>We use reasonable technical measures to protect account and message information. Information is retained while it is needed to operate the service, meet legal obligations, or resolve disputes.</p></section>
        <section><h2>Contact</h2><p>If you have a privacy question, contact us at <a href="mailto:androehap.90@gmail.com">androehap.90@gmail.com</a>.</p></section>
        <footer><Link href="/terms">Terms of Service</Link></footer>
      </article>
    </main>
  );
}
