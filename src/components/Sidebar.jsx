import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";
import {
  LayoutDashboard,
  CheckSquare,
  Flame,
  Calendar as CalendarIcon,
  ShoppingCart,
  Utensils,
  Receipt,
  FileText,
  Settings,
  UserCircle2,
  LogOut,
  Sparkles,
} from "lucide-react";
import { useSelector, useDispatch } from "react-redux";
import { supabase, isSupabaseConfigured, getCurrentUser } from "../supabase";
import BrandWordmark from "./BrandWordmark";
import { getAvatarUrl } from "../utils/avatars";
import { useAuth } from "../AuthContext";
import { useLocale } from "../LocaleContext";
import { resetReduxStoreForExit } from "../demo/demoSession";

const navLinks = [
  { path: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { path: "/tasks", label: "Tasks", icon: CheckSquare },
  { path: "/habits", label: "Habits", icon: Flame },
  { path: "/calendar", label: "Calendar", icon: CalendarIcon },
  { path: "/grocery", label: "Grocery", icon: ShoppingCart },
  { path: "/meal-planner", label: "Meal Planner", icon: Utensils },
  { path: "/expenses", label: "Expenses", icon: Receipt },
  { path: "/notes", label: "Notes", icon: FileText },
  { path: "/sam", label: "Sam AI", icon: Sparkles },
];

export default function Sidebar() {
  const location = useLocation();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { user: authUser, isDemo, signOut } = useAuth();
  const { resetDemoLocale } = useLocale();
  const profile = useSelector((state) => state.profile || {});
  const [user, setUser] = useState(null);

  useEffect(() => {
    let active = true;

    const loadUser = async () => {
      if (!isSupabaseConfigured) {
        const local = localStorage.getItem("tm.local_user");
        if (!active) return;
        setUser(local ? JSON.parse(local) : { id: "local-user", email: "local@example.com", user_metadata: { display_name: "Local User" } });
        return;
      }

      const currentUser = await getCurrentUser();
      if (active) setUser(currentUser);
    };

    loadUser();

    let subscription = null;
    if (isSupabaseConfigured && supabase) {
      const { data } = supabase.auth.onAuthStateChange((_event, session) => {
        if (active) setUser(session?.user ?? null);
      });
      subscription = data?.subscription;
    }

    return () => {
      active = false;
      if (subscription) subscription.unsubscribe();
    };
  }, []);

  const activeUser = authUser || user;
  const displayName = activeUser?.user_metadata?.display_name || activeUser?.user_metadata?.full_name || activeUser?.email?.split('@')[0] || "User";

  const handleExitDemo = async () => {
    await signOut();
    resetDemoLocale();
    resetReduxStoreForExit(dispatch);
    navigate("/login", { replace: true });
  };

  return (
    <aside className="hidden lg:flex flex-col border-b border-slate-200/80 bg-white/75 p-3 backdrop-blur-xl dark:border-slate-800/60 dark:bg-[#121214]/80 lg:h-full lg:w-64 lg:border-b-0 lg:border-r lg:p-4 shrink-0 no-scrollbar overflow-hidden">
      <div className="mb-4 px-1 py-1 lg:mb-5 shrink-0">
        <Link to="/dashboard" className="leading-none block hover:opacity-90 transition-opacity" title="Minddo Home">
          <BrandWordmark compact showTagline className="leading-none" />
        </Link>
      </div>

      <nav className="grid grid-cols-2 gap-2 overflow-y-auto no-scrollbar pr-1 sm:grid-cols-3 lg:grid-cols-1 lg:gap-1 lg:space-y-1 lg:pr-1 flex-1" aria-label="Sidebar navigation">
        {navLinks.map(({ path, label, icon: Icon }) => {
          const isCurrent =
            location.pathname === path ||
            (path === "/expenses" && location.pathname === "/money") ||
            (path === "/sam" && location.pathname === "/command-center");
          return (
            <NavLink
              key={path}
              to={path}
              end
              aria-current={isCurrent ? "page" : undefined}
              className={() =>
                `sidebar-item ${
                  isCurrent
                    ? "!bg-[#703ceb] !text-white font-semibold shadow-md shadow-[#703ceb]/25"
                    : "text-slate-700 dark:text-slate-200 hover:bg-[#703ceb]/10 hover:text-[#703ceb] dark:hover:bg-[#703ceb]/20 dark:hover:text-[#d0bdfb]"
                }`
              }
            >
              <Icon className="h-4 w-4 lg:h-5 lg:w-5 shrink-0" aria-hidden="true" />
              <span className="text-xs lg:text-sm truncate">{label}</span>
            </NavLink>
          );
        })}
      </nav>

      {/* User & Settings Dedicated Area */}
      <div className="mt-auto border-t border-slate-200 pt-3 dark:border-slate-800 lg:pt-4 space-y-1">
        {isDemo && (
          <button
            type="button"
            onClick={handleExitDemo}
            className="sidebar-item w-full text-amber-700 hover:bg-amber-50 hover:text-amber-800 dark:text-amber-300 dark:hover:bg-amber-500/10 cursor-pointer"
          >
            <LogOut className="h-4 w-4 lg:h-5 lg:w-5" />
            <span className="text-xs lg:text-sm font-semibold">Exit Demo</span>
          </button>
        )}
        <NavLink
          to="/settings"
          end
          aria-current={location.pathname === "/settings" ? "page" : undefined}
          className={() =>
            `sidebar-item ${
              location.pathname === "/settings"
                ? "!bg-[#703ceb] !text-white font-semibold shadow-md shadow-[#703ceb]/25"
                : "text-slate-700 dark:text-slate-200 hover:bg-[#703ceb]/10 hover:text-[#703ceb] dark:hover:bg-[#703ceb]/20 dark:hover:text-[#d0bdfb]"
            }`
          }
        >
          <Settings className="h-4 w-4 lg:h-5 lg:w-5 shrink-0" aria-hidden="true" />
          <span className="text-xs lg:text-sm">Settings</span>
        </NavLink>
        <NavLink
          to="/profile"
          end
          aria-current={location.pathname === "/profile" ? "page" : undefined}
          className={() =>
            `sidebar-item ${
              location.pathname === "/profile"
                ? "!bg-[#703ceb] !text-white font-semibold shadow-md shadow-[#703ceb]/25"
                : "text-slate-700 dark:text-slate-200 hover:bg-[#703ceb]/10 hover:text-[#703ceb] dark:hover:bg-[#703ceb]/20 dark:hover:text-[#d0bdfb]"
            }`
          }
        >
          <img
            src={getAvatarUrl(profile.avatar_url, profile.full_name || displayName)}
            alt="Profile avatar"
            className="h-5 w-5 sm:h-5.5 sm:w-5.5 rounded-full object-cover shrink-0 border border-slate-200 dark:border-slate-700/80 shadow-2xs"
          />
          <div className="flex flex-col leading-tight min-w-0">
            <span className="text-xs lg:text-sm truncate">Profile</span>
            <span
              className={`text-[11px] truncate ${
                location.pathname === "/profile"
                  ? "text-indigo-100"
                  : "text-slate-600 dark:text-slate-300"
              }`}
            >
              {profile.full_name || displayName}
            </span>
          </div>
        </NavLink>
      </div>
    </aside>
  );
}
