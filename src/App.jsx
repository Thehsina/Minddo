import React, { useEffect, useRef } from "react";
import { BrowserRouter, Routes, Route, Navigate, useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";

import LoginPage from "./pages/LoginPage";
import PrivacyPolicy from "./pages/PrivacyPolicy";
import DeleteAccountPage from "./pages/DeleteAccountPage";
import DashboardPage from "./pages/DashboardPage";
import TasksPage from "./pages/TasksPage";
import HabitsPage from "./pages/HabitsPage";
import CalendarPage from "./pages/CalendarPage";
import NotesPage from "./pages/NotesPage";
import GroceryPage from "./pages/GroceryPage";
import MealPlannerPage from "./pages/MealPlannerPage";
import ExpensesPage from "./pages/ExpensesPage";
import CommandCenterPage from "./pages/CommandCenterPage";
import SettingsPage from "./pages/SettingsPage";
import ProfilePage from "./pages/ProfilePage";
import BrainDumpPage from "./pages/BrainDumpPage";
import ProtectedRoute from "./components/ProtectedRoute";
import ReminderCenter from "./reminders/ReminderCenter";
import Layout from "./components/Layout";
import MinddoSplashScreen from "./components/MinddoSplashScreen";
import { ThemeProvider } from "./ThemeContext";
import { AuthProvider, useAuth } from "./AuthContext";
import { SplashProvider, useSplash, SPLASH_ANIMATION_DURATION } from "./SplashContext";
import { fetchUserProfile } from "./redux/profileSlice";
import { isDemoUser, setDemoActive, loadDemoDataFromSupabase } from "./demo/demoSession";

import ErrorBoundary from "./components/ErrorBoundary";

function AppContent() {
  const { checkAuth } = useAuth();
  const { hideSplash } = useSplash();
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const startupDoneRef = useRef(false);

  useEffect(() => {
    let active = true;

    if (startupDoneRef.current) return;

    // Detect if this is an in-app page refresh (reload) vs fresh app open (including mobile PWA launch)
    const isPageReload = (() => {
      try {
        const navEntries = typeof performance !== "undefined" && performance.getEntriesByType ? performance.getEntriesByType("navigation") : [];
        if (navEntries && navEntries.length > 0) {
          return navEntries[0].type === "reload";
        }
        if (typeof performance !== "undefined" && performance.navigation) {
          return performance.navigation.type === 1;
        }
      } catch {
        // ignore performance navigation read errors
      }
      return Boolean(sessionStorage.getItem("minddo_app_loaded"));
    })();

    const minSplashDuration = isPageReload ? 1200 : SPLASH_ANIMATION_DURATION;
    const timerPromise = new Promise((resolve) => setTimeout(resolve, minSplashDuration));
    const safetyTimeout = new Promise((resolve) => setTimeout(() => resolve(null), 8000));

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
          // ignore storage quota errors
        }

        if (pathname === "/privacy" || pathname === "/delete-account" || pathname === "/splash") {
          hideSplash();
        } else if (resolvedUser) {
          if (publicAuthPaths.includes(pathname)) {
            navigate("/dashboard", { replace: true });
          }
          hideSplash();
        } else {
          if (publicAuthPaths.includes(pathname)) {
            if (pathname !== "/login") {
              navigate("/login", { replace: true });
            }
          } else {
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
    <ErrorBoundary>
      <ReminderCenter />
      <Routes>
        {/* Public / Auth Routes */}
        <Route path="/" element={<LoginPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signin" element={<LoginPage />} />
        <Route path="/signup" element={<LoginPage />} />
        <Route path="/privacy" element={<PrivacyPolicy />} />
        <Route path="/delete-account" element={<DeleteAccountPage />} />

        {/* Standalone Splash Screen Preview Route */}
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
            <Route path="/command-center" element={<CommandCenterPage />} />
            <Route path="/sam" element={<CommandCenterPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/brain-dump" element={<BrainDumpPage />} />
          </Route>
        </Route>

        {/* Fallback Catch-all Route */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </ErrorBoundary>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <SplashProvider>
            <AppContent />
          </SplashProvider>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}