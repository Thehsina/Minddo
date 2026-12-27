import { useState, useEffect } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  CheckSquare,
  Calendar as CalendarIcon,
  Flame,
  MoreHorizontal,
  ShoppingCart,
  Utensils,
  Receipt,
  FileText,
  Sparkles,
  Settings,
  User,
  X,
} from "lucide-react";

const primaryLinks = [
  { path: "/dashboard", label: "Home", icon: LayoutDashboard },
  { path: "/tasks", label: "Tasks", icon: CheckSquare },
  { path: "/calendar", label: "Calendar", icon: CalendarIcon },
  { path: "/habits", label: "Habits", icon: Flame },
];

const moreLinks = [
  { path: "/grocery", label: "Grocery", icon: ShoppingCart, desc: "Lists & budget" },
  { path: "/meal-planner", label: "Meals", icon: Utensils, desc: "Weekly planner" },
  { path: "/expenses", label: "Expenses", icon: Receipt, desc: "Income & spend" },
  { path: "/notes", label: "Notes", icon: FileText, desc: "Quick ideas" },
  { path: "/sam", label: "Sam AI", icon: Sparkles, desc: "Smart assistant" },
  { path: "/settings", label: "Settings", icon: Settings, desc: "Theme & alerts" },
  { path: "/profile", label: "Profile", icon: User, desc: "Your account" },
];

export default function MobileNav() {
  const location = useLocation();
  const navigate = useNavigate();
  const [moreOpen, setMoreOpen] = useState(false);

  // Close sheet on route change
  useEffect(() => {
    setMoreOpen(false);
  }, [location.pathname]);

  // Close on Escape
  useEffect(() => {
    if (!moreOpen) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") setMoreOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [moreOpen]);

  const activeMoreLink = moreLinks.find((item) => item.path === location.pathname);

  return (
    <>
      {/* More Bottom Sheet Menu */}
      {moreOpen && (
        <div
          className="lg:hidden fixed inset-0 z-[70] flex flex-col justify-end bg-slate-950/50 backdrop-blur-[2px]"
          onClick={() => setMoreOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="More pages"
        >
          <div
            className="w-full rounded-t-3xl border-t border-slate-200 bg-white p-4 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-2xl dark:border-slate-800 dark:bg-[#141419] animate-fade-in-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-slate-300 dark:bg-slate-700" aria-hidden="true" />
            <div className="mb-3 flex items-center justify-between px-1">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">More in Minddo</h2>
              <button
                type="button"
                onClick={() => setMoreOpen(false)}
                aria-label="Close more menu"
                className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {moreLinks.map(({ path, label, icon: Icon, desc }) => {
                const isActive = location.pathname === path;
                return (
                  <button
                    key={path}
                    type="button"
                    onClick={() => {
                      setMoreOpen(false);
                      navigate(path);
                    }}
                    className={`flex min-h-[72px] flex-col items-center justify-center rounded-2xl border p-2.5 text-center transition active:scale-95 cursor-pointer ${
                      isActive
                        ? "border-[#703ceb]/40 bg-[#703ceb]/10 text-[#703ceb] dark:bg-[#703ceb]/20 dark:text-[#c5aefa]"
                        : "border-slate-200/80 bg-slate-50/70 text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-[#1b1b22] dark:text-slate-200 dark:hover:bg-[#23232c]"
                    }`}
                  >
                    <Icon className="h-5 w-5 mb-1 shrink-0" aria-hidden="true" />
                    <span className="text-xs font-bold leading-tight">{label}</span>
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 leading-tight mt-0.5 truncate max-w-full">
                      {desc}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Fixed Bottom Nav: 4 Primary + More (Always Fits 360px/390px/430px with Zero Clipping) */}
      <nav
        aria-label="Primary navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-50 border-t border-slate-200/90 bg-white/98 backdrop-blur-md dark:border-slate-800/90 dark:bg-[#121216]/98 shadow-[0_-4px_20px_rgba(0,0,0,0.06)]"
        style={{ paddingBottom: "max(0.35rem, env(safe-area-inset-bottom))" }}
      >
        <div className="grid grid-cols-5 items-center gap-0.5 px-1.5 py-1">
          {primaryLinks.map(({ path, label, icon: Icon }) => {
            const isActive = location.pathname === path;
            return (
              <NavLink
                key={path}
                to={path}
                aria-current={isActive ? "page" : undefined}
                className={`flex min-h-[48px] flex-col items-center justify-center rounded-xl px-1 py-1 text-center transition ${
                  isActive
                    ? "bg-[#703ceb]/10 text-[#703ceb] font-bold dark:bg-[#703ceb]/20 dark:text-[#c5aefa]"
                    : "text-slate-600 font-medium hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                }`}
              >
                <Icon className={`h-5 w-5 shrink-0 ${isActive ? "scale-105" : ""}`} aria-hidden="true" />
                <span className="text-[11px] leading-tight mt-0.5 truncate max-w-full">{label}</span>
              </NavLink>
            );
          })}

          <button
            type="button"
            onClick={() => setMoreOpen((v) => !v)}
            aria-expanded={moreOpen}
            aria-label={activeMoreLink ? `More pages, currently on ${activeMoreLink.label}` : "More pages"}
            className={`flex min-h-[48px] flex-col items-center justify-center rounded-xl px-1 py-1 text-center transition cursor-pointer ${
              moreOpen || activeMoreLink
                ? "bg-[#703ceb]/10 text-[#703ceb] font-bold dark:bg-[#703ceb]/20 dark:text-[#c5aefa]"
                : "text-slate-600 font-medium hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
            }`}
          >
            <MoreHorizontal className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span className="text-[11px] leading-tight mt-0.5 truncate max-w-full">
              {activeMoreLink ? activeMoreLink.label : "More"}
            </span>
          </button>
        </div>
      </nav>
    </>
  );
}
