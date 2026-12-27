import { useEffect, useState } from "react";
import { useDispatch } from "react-redux";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import Sidebar from "./Sidebar";
import MobileHeader from "./MobileHeader";
import MobileNav from "./MobileNav";
import FloatingSamButton from "./FloatingSamButton";
import GlobalQuickAddFab from "./GlobalQuickAddFab";
import OfflineBanner from "./OfflineBanner";
import OnboardingModal, { hasCompletedOnboarding } from "./OnboardingModal";
import { fetchUserProfile } from "../redux/profileSlice";

export default function Layout() {
  const dispatch = useDispatch();
  const location = useLocation();
  const navigate = useNavigate();
  const [showOnboarding, setShowOnboarding] = useState(() => !hasCompletedOnboarding());

  const isDashboard = location.pathname === "/dashboard";
  const isCalendar = location.pathname === "/calendar";
  const isSam = location.pathname === "/sam" || location.pathname === "/command-center";
  const isSettings = location.pathname === "/settings";
  const isExpenses = location.pathname === "/expenses" || location.pathname === "/money";
  const isMealPlanner = location.pathname === "/meal-planner";
  const isGrocery = location.pathname === "/grocery";
  const isHabits = location.pathname === "/habits";
  const isNotes = location.pathname === "/notes";
  const isFixedLayout =
    isDashboard ||
    isCalendar ||
    isSam ||
    isSettings ||
    isExpenses ||
    isMealPlanner ||
    isGrocery ||
    isHabits ||
    isNotes;

  useEffect(() => {
    dispatch(fetchUserProfile());
  }, [dispatch]);

  // Android/TWA back button safety: if user presses back on an inner page when history stack
  // only has the current entry (e.g. opened from PWA shortcut), navigate to /dashboard instead of exiting.
  useEffect(() => {
    const onPopState = () => {
      if (location.pathname !== "/dashboard" && window.history.length <= 1) {
        navigate("/dashboard", { replace: true });
      }
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [location.pathname, navigate]);

  return (
    <div className="layout-container h-[100dvh] max-h-[100dvh] flex flex-col lg:flex-row overflow-hidden bg-slate-50 dark:bg-[#0d0d11]">
      <Sidebar />
      <div className="flex flex-1 flex-col h-full min-h-0 min-w-0 overflow-hidden">
        {!isSam && <MobileHeader />}
        {!isSam && <OfflineBanner />}
        <main
          className={`main-content flex-1 overflow-x-hidden min-h-0 ${
            isSam
              ? "p-0 h-full overflow-hidden"
              : isFixedLayout
              ? "px-3 pt-2 pb-[calc(8.75rem+env(safe-area-inset-bottom))] sm:px-6 sm:pt-3 lg:p-6 lg:pb-6 overflow-y-auto lg:overflow-hidden h-full"
              : "px-3 pt-2 pb-[calc(9rem+env(safe-area-inset-bottom))] sm:px-6 sm:pt-3 lg:p-6 lg:pb-6 overflow-y-auto"
          }`}
        >
          <div className={`mx-auto w-full flex flex-col ${isFixedLayout ? "lg:h-full lg:min-h-0 min-h-full" : "min-h-full"} ${isSam ? "max-w-full h-full" : "max-w-7xl"}`}>
            <Outlet />
          </div>
        </main>
      </div>
      {!isSam && <MobileNav />}
      <FloatingSamButton />
      {!isSam && <GlobalQuickAddFab />}
      {showOnboarding && (
        <OnboardingModal onComplete={() => setShowOnboarding(false)} />
      )}
    </div>
  );
}
