import { Link } from "react-router-dom";

const supportEmail = "minddo.support@gmail.com";

export default function DeleteAccountPage() {
  return (
    <main className="min-h-screen bg-slate-50 px-4 py-10 text-slate-700 dark:bg-slate-900 dark:text-slate-300 sm:py-16">
      <article className="mx-auto max-w-3xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-950 sm:p-10">
        <header className="mb-8 border-b border-slate-200 pb-6 dark:border-slate-800">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Account &amp; Data Deletion Policy — minddo
          </h1>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            Account and data deletion information from Thehsina Ibrahim.
          </p>
        </header>

        <div className="space-y-7 leading-7">
          <section>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              App &amp; Developer Information
            </h2>
            <p className="mt-2">
              This page applies to minddo, developed by Thehsina Ibrahim.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              1. How to Delete Your Account &amp; All Associated Data
            </h2>
            <p className="mt-2">
              <strong>Inside the app:</strong> Open minddo, go to{" "}
              <strong>Settings / Profile</strong>, and tap{" "}
              <strong>Delete Account</strong> to permanently erase your account
              and all synced data immediately.
            </p>
            <p className="mt-3">
              <strong>Without the app (Web Request):</strong> Email{" "}
              <a
                className="text-indigo-600 underline dark:text-indigo-400"
                href={`mailto:${supportEmail}?subject=Delete%20minddo%20Account`}
              >
                {supportEmail}
              </a>{" "}
              from your registered email address with the subject{" "}
              <strong>Delete minddo Account</strong>. Your account and all data
              will be permanently deleted within 7 days.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              2. How to Delete Specific Data Without Deleting Your Account
            </h2>
            <p className="mt-2">
              <strong>Inside the app:</strong> You can individually delete
              specific tasks, habits, notes, meal plans, grocery items, or
              expense records directly inside their respective sections at any
              time without closing your account.
            </p>
            <p className="mt-3">
              <strong>Without the app (Web Request):</strong> Email{" "}
              <a
                className="text-indigo-600 underline dark:text-indigo-400"
                href={`mailto:${supportEmail}?subject=Delete%20Specific%20minddo%20Data`}
              >
                {supportEmail}
              </a>{" "}
              from your registered email address with the subject{" "}
              <strong>Delete Specific minddo Data</strong>, specifying which
              data categories you want removed. The requested data will be
              permanently erased within 7 days while keeping your account
              active.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              3. Data Deleted, Data Retained &amp; Retention Period
            </h2>
            <p className="mt-2">
              <strong>Full account deletion:</strong> Permanently deletes your
              Supabase authentication email/user record and all associated
              content, including tasks, habits, notes, meal plans, grocery
              lists, and expense entries. Zero data is retained after deletion
              is processed: within 7 days for email requests, or immediately
              for in-app deletion.
            </p>
            <p className="mt-3">
              <strong>Partial data deletion:</strong> Permanently deletes the
              requested content items immediately when deleted in-app, or
              within 7 days for email requests. Your authentication email is
              retained to keep your account active.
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
