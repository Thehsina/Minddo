import { useState, useEffect } from "react";
import { useDispatch } from "react-redux";
import { supabase, isSupabaseConfigured, getCurrentUser } from "../supabase";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { Check, Eye, EyeOff, LogIn, UserPlus, Sparkles } from "lucide-react";
import BrandWordmark from "../components/BrandWordmark";
import { useSplash } from "../SplashContext";
import { useAuth } from "../AuthContext";
import { useLocale } from "../LocaleContext";
import {
  startSupabaseDemoSession,
  isDemoUser,
  isDemoMode,
  setDemoActive,
  clearLegacySupabaseAuthTokens,
} from "../demo/demoSession";
import Notification from "../components/Notification";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const BENEFITS = [
  "Tasks, calendar and habits together",
  "Grocery, meals and expenses",
  "Sam AI helps plan your week",
];

const validateForm = ({ isLogin, email, password, name }) => {
  const errors = {};
  if (!isLogin && !name.trim()) {
    errors.name = "Full name is required.";
  } else if (!isLogin && name.trim().length < 2) {
    errors.name = "Name must be at least 2 characters.";
  }
  if (!email.trim()) {
    errors.email = "Email is required.";
  } else if (!EMAIL_REGEX.test(email.trim())) {
    errors.email = "Please enter a valid email address.";
  }
  if (!password) {
    errors.password = "Password is required.";
  } else if (password.length < 6) {
    errors.password = "Password must be at least 6 characters.";
  }
  return errors;
};

const friendlyAuthError = (messageOrCode) => {
  const msg = (messageOrCode || "").toLowerCase();
  if (msg.includes("invalid-email") || msg.includes("invalid email")) {
    return "Please enter a valid email address.";
  }
  if (
    msg.includes("invalid login credentials") ||
    msg.includes("invalid credential") ||
    msg.includes("user-not-found") ||
    msg.includes("wrong-password")
  ) {
    return "Invalid email or password.";
  }
  if (
    msg.includes("email-already-in-use") ||
    msg.includes("already registered") ||
    msg.includes("user already exists")
  ) {
    return "An account with this email already exists.";
  }
  if (msg.includes("weak-password") || msg.includes("password should be at least")) {
    return "Password must be at least 6 characters.";
  }
  if (msg.includes("failed to fetch") || msg.includes("networkerror") || msg.includes("network error")) {
    return "Unable to reach Supabase. Check your internet connection.";
  }
  if (msg.includes("unauthorized") || msg.includes("invalid api key")) {
    return "Supabase credentials are invalid. Verify your anon key and URL.";
  }
  return messageOrCode || "Something went wrong. Please try again.";
};

export default function LoginPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { triggerSplashTransition, showSplash, hideSplash } = useSplash();
  const { setUser } = useAuth();
  const { activateDemoLocale, syncLocaleFromProfile } = useLocale();
  const fromPath = location.state?.from?.pathname || "/dashboard";

  const [isLogin, setIsLogin] = useState(location.pathname !== "/signup");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [authError, setAuthError] = useState("");
  const [loading, setLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [resetEmail, setResetEmail] = useState("");
  const [resetStatus, setResetStatus] = useState({ type: "", message: "" });
  const [resetLoading, setResetLoading] = useState(false);

  const handleForgotPassword = async (e) => {
    e.preventDefault();
    setResetStatus({ type: "", message: "" });
    const target = resetEmail.trim();
    if (!target || !EMAIL_REGEX.test(target)) {
      setResetStatus({ type: "error", message: "Please enter a valid email address." });
      return;
    }
    if (!isSupabaseConfigured || !supabase) {
      setResetStatus({ type: "error", message: "Supabase is not configured on this environment." });
      return;
    }
    setResetLoading(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(target, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (error) throw error;
      setResetStatus({
        type: "success",
        message: "Reset link sent! Check your email inbox (and spam folder).",
      });
    } catch (err) {
      setResetStatus({
        type: "error",
        message: friendlyAuthError(err?.code || err?.message),
      });
    } finally {
      setResetLoading(false);
    }
  };

  useEffect(() => {
    if (location.pathname === "/signup") setIsLogin(false);
    if (location.pathname === "/login" || location.pathname === "/signin") setIsLogin(true);
  }, [location.pathname]);

  useEffect(() => {
    if (!location.state?.accountDeleted) return undefined;
    const timer = window.setTimeout(() => {
      navigate(location.pathname, { replace: true, state: null });
    }, 5000);
    return () => window.clearTimeout(timer);
  }, [location.pathname, location.state, navigate]);

  useEffect(() => {
    let active = true;
    const checkExistingSession = async () => {
      // Never auto-redirect demo sessions (or legacy shared Zara demo tokens) away from /login!
      if (isDemoMode()) {
        return;
      }
      if (!isSupabaseConfigured) {
        const localUser = localStorage.getItem("tm.local_user");
        if (localUser && active) {
          navigate(fromPath || "/dashboard", { replace: true });
        }
        return;
      }
      const currentUser = await getCurrentUser();
      if (!active || !currentUser) return;

      if (isDemoUser(currentUser)) {
        // Clear stale legacy shared Zara Supabase session so /login always shows Login cleanly
        setDemoActive(false);
        clearLegacySupabaseAuthTokens();
        if (supabase) {
          supabase.auth.signOut({ scope: "local" }).catch(() => {});
        }
        if (setUser) setUser(null);
        return;
      }

      navigate(fromPath || "/dashboard", { replace: true });
    };
    checkExistingSession();
    return () => {
      active = false;
    };
  }, [navigate, fromPath, setUser]);

  const clearFieldError = (field) => {
    setErrors((prev) => ({ ...prev, [field]: "" }));
    setAuthError("");
  };

  const toggleMode = () => {
    setIsLogin((prev) => !prev);
    setErrors({});
    setAuthError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setAuthError("");

    const validationErrors = validateForm({ isLogin, email, password, name });
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    if (!isSupabaseConfigured) {
      const displayName = name.trim() || email.trim().split("@")[0];
      const localUser = {
        id: "local-user",
        email: email.trim(),
        user_metadata: { display_name: displayName, full_name: displayName },
      };
      localStorage.setItem("tm.local_user", JSON.stringify(localUser));
      if (!localStorage.getItem("tm.profile")) {
        localStorage.setItem(
          "tm.profile",
          JSON.stringify({ full_name: displayName, email: email.trim() })
        );
      }
      if (setUser) setUser(localUser);
      await triggerSplashTransition(fromPath || "/dashboard", 600);
      return;
    }

    setErrors({});
    setLoading(true);
    try {
      let authUser = null;
      if (isLogin) {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) throw error;
        if (!data?.session) {
          throw new Error("Unable to sign in. Please check your credentials and try again.");
        }
        authUser = data.session.user;
      } else {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { data: { display_name: name.trim() } },
        });
        if (error) throw error;
        if (!data?.session) {
          setAuthError("Account created. Check your email to confirm before signing in.");
          return;
        }
        authUser = data.session.user;
      }
      if (authUser && setUser) setUser(authUser);
      if (syncLocaleFromProfile) syncLocaleFromProfile();
      await triggerSplashTransition(fromPath || "/dashboard", 600);
    } catch (err) {
      setAuthError(friendlyAuthError(err.code || err.message || err.toString()));
    } finally {
      setLoading(false);
    }
  };

  const handleExploreDemo = async () => {
    setErrors({});
    setAuthError("");
    setDemoLoading(true);
    showSplash();
    try {
      const demoUser = await startSupabaseDemoSession(dispatch);
      activateDemoLocale();
      if (demoUser && setUser) setUser(demoUser);
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setAuthError(friendlyAuthError(err?.code || err?.message || err?.toString()));
    } finally {
      hideSplash();
      setDemoLoading(false);
    }
  };

  return (
    <div className="min-h-[100dvh] w-full overflow-x-hidden overflow-y-auto bg-[#FAFAFC] dark:bg-[#0d0d12] flex flex-col justify-between px-4 py-4 sm:px-6 lg:px-10 lg:py-6">
      <Notification
        message={
          location.state?.accountDeleted
            ? "Your account and data have been permanently deleted."
            : ""
        }
      />

      {/* Centered Single-Screen Workspace */}
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center lg:grid lg:grid-cols-12 lg:gap-12">
        {/* Left Column (Desktop full pitch / Mobile compact logo + headline only) */}
        <section className="w-full lg:col-span-6 flex flex-col items-center text-center lg:items-start lg:text-left mb-4 sm:mb-5 lg:mb-0">
          <BrandWordmark
            compact
            showTagline={false}
            className="w-fit"
            imgClassName="h-9 sm:h-11 lg:h-12 w-auto object-contain"
          />

          <h1 className="mt-2.5 lg:mt-6 text-2xl sm:text-3xl lg:text-5xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-tight">
            Plan your day, calmly.
          </h1>

          <p className="mt-1 lg:mt-3 max-w-md text-xs sm:text-sm lg:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
            Tasks, habits, meals, expenses and Sam AI — in one simple workspace.
          </p>

          {/* 3 clean text-only benefit lines on desktop (hidden on mobile to keep zero scroll) */}
          <ul className="hidden lg:flex flex-col gap-3 mt-7 text-sm font-medium text-slate-700 dark:text-slate-200">
            {BENEFITS.map((line) => (
              <li key={line} className="flex items-center gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-teal-500/12 text-teal-700 dark:bg-teal-400/15 dark:text-teal-300">
                  <Check className="h-3.5 w-3.5 stroke-[2.75]" aria-hidden="true" />
                </span>
                <span>{line}</span>
              </li>
            ))}
          </ul>
        </section>

        {/* Right Column: Main Focus Auth Card */}
        <section
          className="w-full max-w-sm lg:max-w-[410px] lg:col-span-6 lg:justify-self-end rounded-3xl border border-slate-200/90 bg-white p-5 sm:p-7 shadow-[0_12px_40px_-16px_rgba(11,15,51,0.12)] dark:border-slate-800 dark:bg-[#15151d]"
          aria-label={isLogin ? "Sign in" : "Create account"}
        >
          <div className="mb-4">
            <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white tracking-tight">
              {isLogin ? "Sign in to Minddo" : "Create your account"}
            </h2>
            <p className="mt-0.5 text-xs sm:text-sm text-slate-600 dark:text-slate-400">
              {isLogin ? "Enter your email and password to continue." : "Start organizing your day in seconds."}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3" noValidate>
            {!isSupabaseConfigured && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
                Supabase is not configured. Check your environment variables.
              </div>
            )}

            {authError && (
              <div
                role="alert"
                className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
              >
                {authError}
              </div>
            )}

            {!isLogin && (
              <div>
                <label
                  htmlFor="auth-name"
                  className="mb-1 block text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200"
                >
                  Full name
                </label>
                <input
                  id="auth-name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  placeholder="Your name"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    clearFieldError("name");
                  }}
                  aria-invalid={Boolean(errors.name)}
                  className={`h-12 w-full rounded-xl border bg-slate-50/70 px-3.5 text-sm sm:text-base text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 dark:bg-[#1c1c27] dark:text-white dark:focus:bg-[#1f1f2b] ${
                    errors.name
                      ? "border-rose-500 focus:ring-rose-500/35"
                      : "border-slate-300 focus:border-[#703ceb] focus:ring-[#703ceb]/25 dark:border-slate-700"
                  }`}
                />
                {errors.name && (
                  <p className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-400">
                    {errors.name}
                  </p>
                )}
              </div>
            )}

            <div>
              <label
                htmlFor="auth-email"
                className="mb-1 block text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200"
              >
                Email
              </label>
              <input
                id="auth-email"
                name="email"
                type="email"
                inputMode="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  clearFieldError("email");
                }}
                aria-invalid={Boolean(errors.email)}
                className={`h-12 w-full rounded-xl border bg-slate-50/70 px-3.5 text-sm sm:text-base text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 dark:bg-[#1c1c27] dark:text-white dark:focus:bg-[#1f1f2b] ${
                  errors.email
                    ? "border-rose-500 focus:ring-rose-500/35"
                    : "border-slate-300 focus:border-[#703ceb] focus:ring-[#703ceb]/25 dark:border-slate-700"
                }`}
              />
              {errors.email && (
                <p className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-400">
                  {errors.email}
                </p>
              )}
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between gap-2">
                <label
                  htmlFor="auth-password"
                  className="block text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200"
                >
                  Password
                </label>
                {isLogin && (
                  <button
                    type="button"
                    onClick={() => {
                      setResetEmail(email);
                      setResetStatus({ type: "", message: "" });
                      setShowForgotModal(true);
                    }}
                    className="text-xs font-semibold text-[#703ceb] hover:underline focus:outline-none focus:underline dark:text-[#c5aefa] cursor-pointer"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <div className="relative">
                <input
                  id="auth-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete={isLogin ? "current-password" : "new-password"}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    clearFieldError("password");
                  }}
                  aria-invalid={Boolean(errors.password)}
                  className={`h-12 w-full rounded-xl border bg-slate-50/70 pl-3.5 pr-12 text-sm sm:text-base text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 dark:bg-[#1c1c27] dark:text-white dark:focus:bg-[#1f1f2b] ${
                    errors.password
                      ? "border-rose-500 focus:ring-rose-500/35"
                      : "border-slate-300 focus:border-[#703ceb] focus:ring-[#703ceb]/25 dark:border-slate-700"
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-xl text-slate-500 hover:text-slate-900 focus:outline-none focus:text-[#703ceb] dark:text-slate-400 dark:hover:text-white cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="h-4.5 w-4.5" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4.5 w-4.5" aria-hidden="true" />
                  )}
                </button>
              </div>
              {errors.password && (
                <p className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-400">
                  {errors.password}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={loading || demoLoading}
              className="mt-1 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#703ceb] text-sm sm:text-base font-semibold text-white shadow-sm hover:bg-[#5f2fd0] focus:outline-none focus:ring-4 focus:ring-[#703ceb]/30 disabled:opacity-65 cursor-pointer"
            >
              {loading ? (
                <span>Please wait...</span>
              ) : (
                <>
                  {isLogin ? <LogIn className="h-4 w-4" aria-hidden="true" /> : <UserPlus className="h-4 w-4" aria-hidden="true" />}
                  <span>{isLogin ? "Sign In" : "Create Account"}</span>
                </>
              )}
            </button>

            <div className="flex items-center py-0.5" aria-hidden="true">
              <div className="h-px flex-1 bg-slate-200 dark:bg-slate-700" />
              <span className="px-3 text-xs font-medium text-slate-500 dark:text-slate-400">or</span>
              <div className="h-px flex-1 bg-slate-200 dark:bg-slate-700" />
            </div>

            <button
              type="button"
              onClick={handleExploreDemo}
              disabled={loading || demoLoading}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-teal-600/30 bg-teal-50/70 text-sm font-semibold text-teal-800 hover:bg-teal-100/80 focus:outline-none focus:ring-4 focus:ring-teal-500/20 dark:border-teal-400/30 dark:bg-teal-500/10 dark:text-teal-200 dark:hover:bg-teal-500/20 disabled:opacity-60 cursor-pointer"
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              <span>{demoLoading ? "Opening demo..." : "Explore Demo"}</span>
            </button>

            <div className="pt-1 text-center text-xs sm:text-sm text-slate-600 dark:text-slate-400">
              {isLogin ? "Don't have an account? " : "Already have an account? "}
              <button
                type="button"
                onClick={toggleMode}
                className="inline-flex min-h-[44px] items-center font-semibold text-[#703ceb] hover:underline focus:outline-none focus:underline dark:text-[#b794ff] cursor-pointer"
              >
                {isLogin ? "Sign Up" : "Sign In"}
              </button>
            </div>
          </form>
        </section>
      </main>

      {/* Subtle Footer */}
      <footer className="mt-2 flex shrink-0 items-center justify-center gap-5 text-xs text-slate-600 dark:text-slate-300">
        <Link
          to="/privacy"
          className="inline-flex min-h-[36px] items-center font-medium hover:text-[#703ceb] hover:underline dark:hover:text-[#c5aefa]"
        >
          Privacy Policy
        </Link>
        <span aria-hidden="true" className="text-slate-400 dark:text-slate-600">·</span>
        <Link
          to="/delete-account"
          className="inline-flex min-h-[36px] items-center font-medium hover:text-[#703ceb] hover:underline dark:hover:text-[#c5aefa]"
        >
          Delete Account
        </Link>
      </footer>

      {/* Forgot Password Modal (does not push sign-in page height) */}
      {showForgotModal && (
        <div
          className="fixed inset-0 z-[9995] flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="forgot-title"
          onClick={() => setShowForgotModal(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-800 dark:bg-[#15151d]"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 id="forgot-title" className="text-base font-bold text-slate-900 dark:text-white">
              Reset your password
            </h3>
            <p className="mt-1 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
              Enter your account email and we&apos;ll send a reset link via Supabase.
            </p>
            <form onSubmit={handleForgotPassword} className="mt-4 space-y-3">
              <input
                type="email"
                autoComplete="email"
                value={resetEmail}
                onChange={(e) => setResetEmail(e.target.value)}
                placeholder="you@example.com"
                autoFocus
                className="h-12 w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 text-sm text-slate-900 focus:border-[#703ceb] focus:outline-none focus:ring-2 focus:ring-[#703ceb]/25 dark:border-slate-700 dark:bg-[#1c1c27] dark:text-white"
              />
              {resetStatus.message && (
                <div
                  role="status"
                  className={`rounded-xl border px-3 py-2 text-xs font-medium ${
                    resetStatus.type === "success"
                      ? "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-200"
                      : "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-200"
                  }`}
                >
                  {resetStatus.message}
                </div>
              )}
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowForgotModal(false)}
                  className="min-h-[44px] rounded-xl border border-slate-200 px-4 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={resetLoading}
                  className="min-h-[44px] rounded-xl bg-[#703ceb] px-4 text-xs font-semibold text-white hover:bg-[#5f2fd0] disabled:opacity-60 cursor-pointer"
                >
                  {resetLoading ? "Sending..." : "Send reset link"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
