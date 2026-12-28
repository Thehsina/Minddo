import React, { Suspense, lazy, useEffect, useRef } from "react";
import { BrowserRouter, Routes, Route, Navigate, useNavigate, useLocation } from "react-router-dom";
import { useDispatch } from "react-redux";

import LoginPage from "./pages/LoginPage";
import DashboardPage from "./pages/DashboardPage";
import ProtectedRoute from "./components/ProtectedRoute";
import ReminderCenter from "./reminders/ReminderCenter";
import Layout from "./components/Layout";
import MinddoSplashScreen from "./components/MinddoSplashScreen";
import { ThemeProvider } from "./ThemeContext";
import { LocaleProvider, useLocale } from "./LocaleContext";
import { AuthProvider, useAuth } from "./AuthContext";
import { SplashProvider, useSplash, SPLASH_ANIMATION_DURATION } from "./SplashContext";
import { fetchUserProfile } from "./redux/profileSlice";
import { isDemoUser, setDemoActive, loadDemoDataFromSupabase, startSupabaseDemoSession } from "./demo/demoSession";
import ErrorBoundary from "./components/ErrorBoundary";

// Lazy-load secondary/heavy routes for faster initial 4G load
const TasksPage = lazy(() => import("./pages/TasksPage"));
const HabitsPage = lazy(() => import("./pages/HabitsPage"));
const CalendarPage = lazy(() => import("./pages/CalendarPage"));
const NotesPage = lazy(() => import("./pages/NotesPage"));
const GroceryPage = lazy(() => import("./pages/GroceryPage"));
const MealPlannerPage = lazy(() => import("./pages/MealPlannerPage"));
const ExpensesPage = lazy(() => import("./pages/ExpensesPage"));
const CommandCenterPage = lazy(() => import("./pages/CommandCenterPage"));
const SettingsPage = lazy(() => import("./pages/SettingsPage"));
const ProfilePage = lazy(() => import("./pages/ProfilePage"));
const BrainDumpPage = lazy(() => import("./pages/BrainDumpPage"));
const PrivacyPolicy = lazy(() => import("./pages/PrivacyPolicy"));
const DeleteAccountPage = lazy(() => import("./pages/DeleteAccountPage"));
const ResetPasswordPage = lazy(() => import("./pages/ResetPasswordPage"));

function RouteFallback() {
  return (
    <div className="flex flex-1 min-h-[240px] items-center justify-center p-6" role="status" aria-label="Loading page">
      <div className="flex flex-col items-center gap-3">
        <div className="h-8 w-8 animate-spin rounded-full border-3 border-[#703ceb] border-t-transparent" />
        <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">Loading...</span>
      </div>
    </div>
  );
}

function DemoRouteLauncher() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { setUser } = useAuth();
  const { activateDemoLocale } = useLocale();

  useEffect(() => {
    let active = true;
    startSupabaseDemoSession(dispatch)
      .then((demoUser) => {
        if (!active) return;
        activateDemoLocale();
        if (setUser && demoUser) setUser(demoUser);
        navigate("/dashboard", { replace: true });
      })
      .catch(() => {
        if (active) navigate("/login", { replace: true });
      });
    return () => {
      active = false;
    };
  }, [dispatch, navigate, setUser, activateDemoLocale]);

  return <RouteFallback />;
}

function AppContent() {
  const { checkAuth } = useAuth();
  const { hideSplash } = useSplash();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();

  const startupDoneRef = useRef(false);

  useEffect(() => {
    let active = true;
    if (startupDoneRef.current) return;

    const isPageReload = (() => {
      try {
        const navEntries = typeof performance !== "undefined" && performance.getEntriesByType ? performance.getEntriesByType("navigation") : [];
        if (navEntries && navEntries.length > 0) return navEntries[0].type === "reload";
        if (typeof performance !== "undefined" && performance.navigation) return performance.navigation.type === 1;
      } catch {
        // ignore
      }
      return Boolean(sessionStorage.getItem("minddo_app_loaded"));
    })();

    const minSplashDuration = isPageReload ? 800 : Math.min(SPLASH_ANIMATION_DURATION, 2600);
    const timerPromise = new Promise((resolve) => setTimeout(resolve, minSplashDuration));
    const safetyTimeout = new Promise((resolve) => setTimeout(() => resolve(null), 6000));

    const initializeApp = async () => {
      try {
        const authAndPreloadPromise = (async () => {
          const resolvedUser = await Promise.race([checkAuth(), safetyTimeout]);
          if (!active) return null;

          if (resolvedUser) {
            if (isDemoUser(resolvedUser)) {
              setDemoActive(true);
              try {
                await loadDemoDataFromSupabase(dispatch);
              } catch (e) {
                console.debug("Non-fatal demo preload info:", e);
              }
            } else {
              try {
                await dispatch(fetchUserProfile());
              } catch (e) {
                console.debug("Non-fatal profile preload info:", e);
              }
            }
          }
          return resolvedUser;
        })();

        const [resolvedUser] = await Promise.all([authAndPreloadPromise, timerPromise]);
        if (!active) return;

        const pathname = window.location.pathname;
        const publicAuthPaths = ["/", "/login", "/signin", "/signup"];

        startupDoneRef.current = true;
        try {
          sessionStorage.setItem("minddo_app_loaded", "true");
        } catch {
          // ignore
        }

        if (
          pathname === "/privacy" ||
          pathname === "/delete-account" ||
          pathname === "/reset-password" ||
          pathname === "/splash" ||
          pathname === "/demo"
        ) {
          hideSplash();
        } else if (resolvedUser) {
          if (publicAuthPaths.includes(pathname)) {
            navigate("/dashboard", { replace: true });
          }
          hideSplash();
        } else {
          if (!publicAuthPaths.includes(pathname)) {
            navigate("/login", { replace: true });
          }
          hideSplash();
        }
      } catch (err) {
        console.error("App initialization error:", err);
        startupDoneRef.current = true;
        hideSplash();
      }
    };

    initializeApp();
    return () => {
      active = false;
    };
  }, [checkAuth, dispatch, navigate, hideSplash]);

  return (
    <ErrorBoundary resetKey={location.pathname}>
      <ReminderCenter />
      <Suspense fallback={<RouteFallback />}>
        <Routes>
          {/* Public / Auth / Landing Routes */}
          <Route path="/" element={<LoginPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signin" element={<LoginPage />} />
          <Route path="/signup" element={<LoginPage />} />
          <Route path="/demo" element={<DemoRouteLauncher />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          <Route path="/privacy" element={<PrivacyPolicy />} />
          <Route path="/delete-account" element={<DeleteAccountPage />} />
          <Route path="/splash" element={<MinddoSplashScreen />} />

          {/* Protected Route Boundary */}
          <Route element={<ProtectedRoute />}>
            <Route element={<Layout />}>
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/tasks" element={<TasksPage />} />
              <Route path="/habits" element={<HabitsPage />} />
              <Route path="/calendar" element={<CalendarPage />} />
              <Route path="/notes" element={<NotesPage />} />
              <Route path="/grocery" element={<GroceryPage />} />
              <Route path="/meal-planner" element={<MealPlannerPage />} />
              <Route path="/expenses" element={<ExpensesPage />} />
              <Route path="/money" element={<ExpensesPage />} />
              <Route path="/command-center" element={<ErrorBoundary><CommandCenterPage /></ErrorBoundary>} />
              <Route path="/sam" element={<ErrorBoundary><CommandCenterPage /></ErrorBoundary>} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="/profile" element={<ProfilePage />} />
              <Route path="/brain-dump" element={<BrainDumpPage />} />
            </Route>
          </Route>

          {/* Fallback Catch-all Route */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </ErrorBoundary>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <LocaleProvider>
        <AuthProvider>
          <BrowserRouter>
            <SplashProvider>
              <AppContent />
            </SplashProvider>
          </BrowserRouter>
        </AuthProvider>
      </LocaleProvider>
    </ThemeProvider>
  );
}
