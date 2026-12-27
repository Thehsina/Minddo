import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Eye, EyeOff, LockKeyhole, CheckCircle2, AlertCircle } from "lucide-react";
import { supabase, isSupabaseConfigured } from "../supabase";
import BrandWordmark from "../components/BrandWordmark";

export default function ResetPasswordPage() {
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [ready, setReady] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setError("Supabase is not configured on this environment.");
      return;
    }

    let active = true;
    const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      if (event === "PASSWORD_RECOVERY" || session?.user) {
        setReady(true);
      }
    });

    supabase.auth.getSession().then(({ data }) => {
      if (active && data?.session?.user) {
        setReady(true);
      }
    });

    return () => {
      active = false;
      authListener?.subscription?.unsubscribe();
    };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!password || password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    if (!supabase) {
      setError("Supabase is not configured.");
      return;
    }

    setLoading(true);
    try {
      const { error: updateErr } = await supabase.auth.updateUser({ password });
      if (updateErr) throw updateErr;
      setSuccess(true);
      setTimeout(() => navigate("/dashboard", { replace: true }), 1800);
    } catch (err) {
      setError(err?.message || "Could not update password. Request a new reset link.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[100dvh] w-full bg-[#FAFAFC] dark:bg-[#0d0d12] flex flex-col items-center justify-center px-4 py-6">
      <div className="mb-6">
        <BrandWordmark compact showTagline={false} imgClassName="h-10 w-auto object-contain" />
      </div>

      <section className="w-full max-w-sm rounded-3xl border border-slate-200/90 bg-white p-6 shadow-lg dark:border-slate-800 dark:bg-[#15151d]">
        <div className="mb-4 flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#703ceb]/12 text-[#703ceb] dark:bg-[#703ceb]/25 dark:text-[#c5aefa]">
            <LockKeyhole className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-slate-900 dark:text-white leading-tight">
              Set new password
            </h1>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Choose a secure password for Minddo.
            </p>
          </div>
        </div>

        {success ? (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-200 flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 shrink-0" />
            <span>Password updated! Redirecting you to Minddo...</span>
          </div>
        ) : !ready ? (
          <div className="space-y-4">
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs sm:text-sm text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
              Open this page directly from the password reset email link sent by Supabase. If your link expired, request a new one below.
            </div>
            <Link
              to="/login"
              className="flex h-11 w-full items-center justify-center rounded-xl bg-[#703ceb] text-sm font-semibold text-white hover:bg-[#5f2fd0]"
            >
              Back to Sign In
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3.5">
            {error && (
              <div
                role="alert"
                className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
              >
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div>
              <label htmlFor="reset-password" className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                New password
              </label>
              <div className="relative">
                <input
                  id="reset-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className="h-12 w-full rounded-xl border border-slate-300 bg-slate-50/70 pl-3.5 pr-12 text-sm text-slate-900 focus:border-[#703ceb] focus:outline-none focus:ring-2 focus:ring-[#703ceb]/25 dark:border-slate-700 dark:bg-[#1c1c27] dark:text-white"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((p) => !p)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white cursor-pointer"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="reset-confirm" className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                Confirm password
              </label>
              <input
                id="reset-confirm"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repeat new password"
                className="h-12 w-full rounded-xl border border-slate-300 bg-slate-50/70 px-3.5 text-sm text-slate-900 focus:border-[#703ceb] focus:outline-none focus:ring-2 focus:ring-[#703ceb]/25 dark:border-slate-700 dark:bg-[#1c1c27] dark:text-white"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex h-12 w-full items-center justify-center rounded-xl bg-[#703ceb] text-sm font-semibold text-white hover:bg-[#5f2fd0] disabled:opacity-60 cursor-pointer"
            >
              {loading ? "Updating..." : "Update Password"}
            </button>
          </form>
        )}
      </section>
    </div>
  );
}
