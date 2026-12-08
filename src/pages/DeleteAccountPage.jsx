import { Link } from "react-router-dom";

export default function DeleteAccountPage() {
  return (
    <main className="min-h-screen bg-slate-50 px-4 py-10 text-slate-700 dark:bg-slate-900 dark:text-slate-300 sm:py-16">
      <article className="mx-auto max-w-3xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-950 sm:p-10">
        <header className="mb-8 border-b border-slate-200 pb-6 dark:border-slate-800">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Delete Your minddo Account
          </h1>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            Account deletion options for minddo, by Thehsina Ibrahim.
          </p>
        </header>

        <div className="space-y-7 leading-7">
          <section>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              Delete your account in the app
            </h2>
            <p className="mt-2">
              While signed in, open <strong>Settings</strong> and choose{" "}
              <strong>Delete Account</strong>. Review the warning and confirm to
              permanently delete your account and associated data immediately.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              Request deletion by email
            </h2>
            <p className="mt-2">
              If you have uninstalled the app or cannot access your account, email{" "}
              <a
                className="text-indigo-600 underline dark:text-indigo-400"
                href="mailto:minddo.support@gmail.com?subject=minddo%20account%20deletion%20request"
              >
                minddo.support@gmail.com
              </a>{" "}
              from the email address associated with your account and request
              account deletion. All user data—including tasks, habits, notes, meal
              plans, grocery lists, expenses, and your account email—will be
              permanently erased within 7 days, with zero data retained.
            </p>
          </section>
        </div>

        <footer className="mt-10 flex flex-wrap gap-5 border-t border-slate-200 pt-5 dark:border-slate-800">
          <Link
            className="text-sm font-medium text-indigo-600 hover:underline dark:text-indigo-400"
            to="/login"
          >
            Back to sign in
          </Link>
          <Link
            className="text-sm font-medium text-indigo-600 hover:underline dark:text-indigo-400"
            to="/privacy"
          >
            Privacy Policy
          </Link>
        </footer>
      </article>
    </main>
  );
}
