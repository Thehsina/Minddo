import { Link } from "react-router-dom";

export default function PrivacyPolicy() {
  return (
    <main className="min-h-screen bg-slate-50 px-4 py-10 text-slate-700 dark:bg-slate-900 dark:text-slate-300 sm:py-16">
      <article className="mx-auto max-w-3xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-950 sm:p-10">
        <header className="mb-8 border-b border-slate-200 pb-6 dark:border-slate-800">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Privacy Policy
          </h1>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            How minddo handles your information.
          </p>
        </header>

        <div className="space-y-7 leading-7">
          <section>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              App &amp; Developer Info
            </h2>
            <p className="mt-2">
              This Privacy Policy applies to the minddo application, developed by
              Thehsina Ibrahim. For privacy inquiries or account deletion requests,
              email{" "}
              <a className="text-indigo-600 underline dark:text-indigo-400" href="mailto:minddo.support@gmail.com">
                minddo.support@gmail.com
              </a>
              .
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              Data We Collect &amp; Use
            </h2>
            <p className="mt-2">
              minddo collects account authentication details (your email address)
              and the productivity content you create, including tasks, habits,
              notes, meal plans, grocery lists, and expense entries. This data is
              stored securely via Supabase and used strictly to provide core app
              functionality and sync your information across sessions. Your data
              is never sold or shared with third-party advertisers.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              Data Security
            </h2>
            <p className="mt-2">
              All data is encrypted in transit over HTTPS/TLS and protected via
              authenticated database access.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              Sam AI &amp; Recipe Assistant
            </h2>
            <p className="mt-2">
              When you ask Sam AI a complex question or request a recipe for a new
              dish not already in Minddo&apos;s shared recipe cache, only the minimal
              text needed for that request may be sent securely through our server to
              free AI providers (such as Google Gemini or Groq) to generate a response
              or recipe. Minddo does not send your password, email address, or
              unrelated personal data to AI providers, and generated recipes are
              cached to improve speed and privacy.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              Data Retention &amp; Deletion Policy
            </h2>
            <p className="mt-2">
              Your data is retained while your account is active. You can delete
              individual items in the app or request complete account and data
              deletion at any time by emailing{" "}
              <a className="text-indigo-600 underline dark:text-indigo-400" href="mailto:minddo.support@gmail.com">
                minddo.support@gmail.com
              </a>
              . Emailing this address is our web-based account deletion request
              mechanism.
            </p>
          </section>
        </div>

        <footer className="mt-10 border-t border-slate-200 pt-5 dark:border-slate-800">
          <Link
            className="text-sm font-medium text-indigo-600 hover:underline dark:text-indigo-400"
            to="/login"
          >
            Back to sign in
          </Link>
          <Link
            className="ml-5 text-sm font-medium text-indigo-600 hover:underline dark:text-indigo-400"
            to="/delete-account"
          >
            Delete account
          </Link>
        </footer>
      </article>
    </main>
  );
}
