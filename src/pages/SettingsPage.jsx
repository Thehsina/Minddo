import { useState, useMemo, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import { useTheme } from "../ThemeContext";
import { useAuth } from "../AuthContext";
import { useLocale } from "../LocaleContext";
import {
  COUNTRIES,
  CURRENCIES,
  DATE_FORMATS,
  TIME_FORMATS,
  getAllTimezones,
} from "../utils/localeData";
import { supabase, isSupabaseConfigured } from "../supabase";
import { useSelector, useDispatch } from "react-redux";
import { resetReduxStoreForExit, startSupabaseDemoSession } from "../demo/demoSession";
import {
  Bell,
  Moon,
  Sun,
  LogOut,
  Trash2,
  Settings as SettingsIcon,
  LockKeyhole,
  Check,
  AlertCircle,
  X,
  Type,
  Vibrate,
  Sparkles,
  Globe,
  Search,
  ChevronDown,
  Info,
} from "lucide-react";
import { ONBOARDING_STORAGE_KEY } from "../components/OnboardingModal";
import { Link, useNavigate } from "react-router-dom";
import {
  getBrowserNotificationPermission,
  readNotificationSettings,
  requestBrowserNotificationPermission,
  saveNotificationSettings,
} from "../utils/notifications";

export default function SettingsPage() {
  const { darkMode, toggleDarkMode, fontSize, setFontSize, hapticsEnabled, setHapticsEnabled } = useTheme();
  const { signOut, user, isDemo, setUser } = useAuth();
  const {
    country,
    countryMeta,
    timezone,
    currency,
    currencyMeta,
    dateFormat,
    timeFormat,
    currencyNotice,
    clearCurrencyNotice,
    syncWarning,
    updateLocalePrefs,
    resetDemoLocale,
    formatMoney,
    formatDate,
    formatTime,
  } = useLocale();
  const dispatch = useDispatch();
  const profile = useSelector((state) => state.profile || {});
  const navigate = useNavigate();

  const [countryDropdownOpen, setCountryDropdownOpen] = useState(false);
  const [countrySearch, setCountrySearch] = useState("");
  const countryDropdownRef = useRef(null);
  const allTimezones = useMemo(() => getAllTimezones(), []);

  useEffect(() => {
    if (!countryDropdownOpen) return undefined;
    const handleClickOutside = (e) => {
      if (countryDropdownRef.current && !countryDropdownRef.current.contains(e.target)) {
        setCountryDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [countryDropdownOpen]);

  const filteredCountries = useMemo(() => {
    const q = countrySearch.trim().toLowerCase();
    if (!q) return COUNTRIES;
    return COUNTRIES.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q) ||
        c.currency.toLowerCase().includes(q)
    );
  }, [countrySearch]);

  const [permission, setPermission] = useState(() => getBrowserNotificationPermission());
  const [notificationSettings, setNotificationSettings] = useState(() => readNotificationSettings());
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordStatus, setPasswordStatus] = useState({ type: "", message: "" });
  const [changingPassword, setChangingPassword] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [showDeleteAccountModal, setShowDeleteAccountModal] = useState(false);
  const [demoResetDone, setDemoResetDone] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [deleteAccountError, setDeleteAccountError] = useState("");

  const displayName = profile?.full_name || user?.user_metadata?.full_name || user?.email?.split("@")[0] || "Sara";

  const requestNotifications = async () => {
    if (!("Notification" in window)) return;
    try {
      const result = await requestBrowserNotificationPermission();
      setPermission(result);
      setNotificationSettings((current) => saveNotificationSettings({ ...current, enabled: result === "granted" }));
    } catch {
      const nextPermission = getBrowserNotificationPermission();
      setPermission(nextPermission);
      setNotificationSettings((current) => saveNotificationSettings({ ...current, enabled: nextPermission === "granted" }));
    }
  };

  const updateNotificationSetting = (key, value) => {
    const next = saveNotificationSettings({ ...notificationSettings, [key]: value });
    setNotificationSettings(next);
  };

  const handlePasswordChange = async (e) => {
    if (e) e.preventDefault();
    setPasswordStatus({ type: "", message: "" });

    if (isDemo) {
      setPasswordStatus({
        type: "error",
        message: "Password changes are disabled in Demo Mode.",
      });
      return;
    }

    if (!isSupabaseConfigured) {
      setPasswordStatus({
        type: "error",
        message: "Password change is available when Supabase is connected.",
      });
      return;
    }

    if (!newPassword.trim() || !confirmPassword.trim()) {
      setPasswordStatus({ type: "error", message: "Please fill in both password fields." });
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordStatus({ type: "error", message: "Passwords do not match." });
      return;
    }

    if (newPassword.length < 6) {
      setPasswordStatus({ type: "error", message: "Password must be at least 6 characters." });
      return;
    }

    try {
      setChangingPassword(true);
      const { error } = await supabase.auth.updateUser({ password: newPassword });

      if (error) throw error;

      setPasswordStatus({ type: "success", message: "Password updated successfully." });
      setNewPassword("");
      setConfirmPassword("");
      setTimeout(() => {
        setShowPasswordModal(false);
        setPasswordStatus({ type: "", message: "" });
      }, 1500);
    } catch (error) {
      setPasswordStatus({
        type: "error",
        message: error?.message || "Could not update password. Please try again.",
      });
    } finally {
      setChangingPassword(false);
    }
  };

  const handleLogout = async () => {
    if (isDemo) {
      await signOut();
      resetDemoLocale();
      resetReduxStoreForExit(dispatch);
      navigate("/login", { replace: true });
      return;
    }

    try {
      await signOut();
      navigate("/");
    } catch (err) {
      console.error("Logout error:", err);
      localStorage.removeItem("tm.local_user");
      navigate("/");
    }
  };

  const handleDeleteAccount = async () => {
    if (!user || isDemo) return;
    if (!supabase) {
      setDeleteAccountError("Account deletion is unavailable because Supabase is not configured.");
      return;
    }

    setDeletingAccount(true);
    setDeleteAccountError("");

    try {
      const { error } = await supabase.rpc("delete_user");
      if (error) throw error;

      try {
        const { error: signOutError } = await supabase.auth.signOut();
        if (signOutError) {
          console.error("Could not sign out after account deletion:", signOutError);
          try {
            await supabase.auth.signOut({ scope: "local" });
          } catch (localSignOutError) {
            console.error("Could not clear the local Supabase session:", localSignOutError);
          }
        }
      } catch (signOutError) {
        console.error("Could not sign out after account deletion:", signOutError);
        try {
          await supabase.auth.signOut({ scope: "local" });
        } catch (localSignOutError) {
          console.error("Could not clear the local Supabase session:", localSignOutError);
        }
      }

      try {
        localStorage.clear();
      } catch (storageError) {
        console.error("Could not clear local storage after account deletion:", storageError);
      }

      setUser(null);
      resetReduxStoreForExit(dispatch);
      navigate("/login", {
        replace: true,
        state: { accountDeleted: true },
      });
    } catch (error) {
      console.error("Account deletion failed:", error);
      setDeleteAccountError(
        error?.message || "Could not delete your account. Please try again."
      );
    } finally {
      setDeletingAccount(false);
    }
  };

  return (
    <div className="w-full max-w-5xl mx-auto flex flex-col gap-3 sm:gap-4 pb-8">
      {/* Compact Top Header */}
      <div className="shrink-0 flex items-center justify-between gap-3 pb-1 border-b border-slate-200/60 dark:border-slate-800/60">
        <div className="flex items-center gap-2 sm:gap-2.5">
          <div className="w-7 h-7 sm:w-8 sm:h-8 bg-indigo-100 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 rounded-xl flex items-center justify-center shrink-0">
            <SettingsIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </div>
          <div>
            <h1 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white tracking-tight leading-tight">
              Settings
            </h1>
            <p className="text-[10px] sm:text-xs text-slate-500 dark:text-slate-400 leading-none mt-0.5">
              App preferences & security
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-[10px] sm:text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
            Minddo v2.4
          </span>
        </div>
      </div>

      {/* Main Settings Bento Area: crisp balanced 2-column desktop layout */}
      <div className="grid grid-cols-1 lg:grid-cols-2 items-start gap-3 sm:gap-4">
        {/* Row 1: Appearance & Security (2 equal columns on mobile and desktop) */}
        <div className="grid grid-cols-2 gap-2 sm:gap-2.5 shrink-0">
          {/* Tile 1: Dark Mode */}
          <div className="bento-card !p-2.5 sm:!p-3.5 rounded-2xl flex flex-col justify-between hover:border-purple-300/60 dark:hover:border-purple-500/40 transition-all">
            <div className="flex items-center justify-between gap-2">
              <div className="w-7 h-7 sm:w-8 sm:h-8 bg-purple-100 dark:bg-purple-500/20 text-purple-600 dark:text-purple-400 rounded-xl flex items-center justify-center shrink-0">
                {darkMode ? <Moon className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> : <Sun className="w-3.5 h-3.5 sm:w-4 sm:h-4" />}
              </div>

              {/* iOS Toggle Switch */}
              <label className="relative inline-flex items-center cursor-pointer shrink-0" aria-label="Toggle Dark Mode">
                <input
                  id="dark-theme-toggle"
                  type="checkbox"
                  className="sr-only peer"
                  checked={darkMode}
                  onChange={toggleDarkMode}
                />
                <div className="w-10 h-5 sm:w-11 sm:h-6 bg-slate-200 peer-focus:outline-none rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-5 peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 sm:after:h-5 sm:after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-indigo-600"></div>
              </label>
            </div>

            <div className="mt-1 sm:mt-1.5">
              <h3 className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-white leading-tight">
                Dark Theme
              </h3>
              <p className="text-[10px] sm:text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                {darkMode ? "Dark active" : "Light active"}
              </p>
            </div>
          </div>

          {/* Tile 2: Password & Security */}
          <div className="bento-card !p-2.5 sm:!p-3.5 rounded-2xl flex flex-col justify-between hover:border-violet-300/60 dark:hover:border-violet-500/40 transition-all">
            <div className="flex items-center justify-between gap-2">
              <div className="w-7 h-7 sm:w-8 sm:h-8 bg-violet-100 dark:bg-violet-500/20 text-violet-600 dark:text-violet-400 rounded-xl flex items-center justify-center shrink-0">
                <LockKeyhole className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </div>

              <button
                type="button"
                onClick={() => setShowPasswordModal(true)}
                className="inline-flex items-center justify-center rounded-xl bg-indigo-600 hover:bg-indigo-700 active:scale-95 px-2.5 py-1 text-[11px] sm:text-xs font-semibold text-white shadow-xs transition cursor-pointer shrink-0"
              >
                Change
              </button>
            </div>

            <div className="mt-1 sm:mt-1.5">
              <h3 className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-white leading-tight">
                Password
              </h3>
              <p className="text-[10px] sm:text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                Update credentials
              </p>
            </div>
          </div>
        </div>

        {/* Row 2: Text Size & Haptics Preferences */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 shrink-0">
          {/* Font Size Card */}
          <div className="bento-card !p-3 sm:!p-3.5 rounded-2xl flex flex-col gap-2.5">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 bg-[#703ceb]/15 text-[#703ceb] dark:text-[#b794ff] rounded-xl flex items-center justify-center shrink-0">
                <Type className="w-4 h-4" aria-hidden="true" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white leading-tight">
                  Font Size
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  Applies across all pages
                </p>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-1.5" role="radiogroup" aria-label="Font size">
              {[
                { id: "small", label: "Small" },
                { id: "medium", label: "Medium" },
                { id: "large", label: "Large" },
              ].map((opt) => {
                const active = fontSize === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setFontSize(opt.id)}
                    className={`min-h-[42px] rounded-xl text-xs font-bold border transition cursor-pointer ${
                      active
                        ? "bg-[#703ceb] text-white border-[#703ceb] shadow-xs"
                        : "bg-slate-50 text-slate-700 border-slate-200 dark:bg-[#1a1a22] dark:text-slate-200 dark:border-slate-700"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Haptics & Onboarding Card */}
          <div className="bento-card !p-3 sm:!p-3.5 rounded-2xl flex flex-col justify-between gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 bg-teal-100 dark:bg-teal-500/20 text-teal-700 dark:text-teal-300 rounded-xl flex items-center justify-center shrink-0">
                  <Vibrate className="w-4 h-4" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white leading-tight">
                    Haptic Feedback
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-snug mt-0.5">
                    Gentle pulse when completing items
                  </p>
                </div>
              </div>
              <label className="relative inline-flex items-center cursor-pointer shrink-0" aria-label="Toggle haptic feedback">
                <input
                  type="checkbox"
                  className="sr-only peer"
                  checked={hapticsEnabled}
                  onChange={(e) => setHapticsEnabled(e.target.checked)}
                />
                <div className="w-11 h-6 bg-slate-200 rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-5 peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-teal-600" />
              </label>
            </div>

            <button
              type="button"
              onClick={() => {
                try {
                  localStorage.removeItem(ONBOARDING_STORAGE_KEY);
                } catch {
                  // ignore
                }
                navigate("/dashboard");
                window.location.reload();
              }}
              className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-[#703ceb]/30 bg-[#703ceb]/10 px-3 text-xs font-bold text-[#703ceb] dark:text-[#b794ff] hover:bg-[#703ceb]/20 transition cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Replay Welcome Tour
            </button>
          </div>
        </div>

        {/* Row 3: Region, Timezone & Currency Preferences */}
        <div className="lg:col-span-2 bento-card !p-3.5 sm:!p-4 rounded-2xl flex flex-col gap-3 !overflow-visible">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 bg-teal-100 dark:bg-teal-500/20 text-teal-700 dark:text-teal-300 rounded-xl flex items-center justify-center shrink-0">
                <Globe className="w-4 h-4" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white leading-tight">
                  Country, Timezone & Currency
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-snug mt-0.5">
                  Controls dates, reminders, and money formatting across the app
                  {isDemo ? " (resets on Exit Demo)" : ""}.
                </p>
              </div>
            </div>
            <div className="text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-xl shrink-0">
              {formatMoney(1200)} · {formatDate(new Date())} · {formatTime(new Date())}
            </div>
          </div>

          {currencyNotice && (
            <div
              role="status"
              className="flex items-start justify-between gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-200"
            >
              <div className="flex items-start gap-2">
                <Info className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{currencyNotice}</span>
              </div>
              <button
                type="button"
                onClick={clearCurrencyNotice}
                aria-label="Dismiss currency notice"
                className="p-0.5 rounded-lg hover:bg-amber-200/60 dark:hover:bg-amber-500/25 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {syncWarning && !isDemo && (
            <div className="flex items-start gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs text-indigo-800 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-200">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{syncWarning}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {/* Searchable Country Dropdown */}
            <div className="relative flex flex-col gap-1" ref={countryDropdownRef}>
              <label
                htmlFor="settings-country-btn"
                className="text-xs font-semibold text-slate-700 dark:text-slate-200"
              >
                Country
              </label>
              <button
                id="settings-country-btn"
                type="button"
                aria-haspopup="listbox"
                aria-expanded={countryDropdownOpen}
                onClick={() => setCountryDropdownOpen((prev) => !prev)}
                className="flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 text-left text-sm text-slate-900 transition hover:border-[#703ceb]/50 focus:outline-none focus:ring-2 focus:ring-[#703ceb]/40 dark:border-slate-700 dark:bg-[#1a1a22] dark:text-white cursor-pointer"
              >
                <span className="flex items-center gap-2 truncate">
                  <span aria-hidden="true">{countryMeta.flag}</span>
                  <span className="truncate font-medium">{countryMeta.name}</span>
                </span>
                <ChevronDown className="h-4 w-4 shrink-0 text-slate-500 dark:text-slate-300" aria-hidden="true" />
              </button>

              {countryDropdownOpen && (
                <div className="absolute left-0 right-0 top-full z-40 mt-1.5 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl dark:border-slate-700 dark:bg-[#181820]">
                  <div className="relative mb-2">
                    <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                    <input
                      type="text"
                      value={countrySearch}
                      onChange={(e) => setCountrySearch(e.target.value)}
                      placeholder="Search country or currency..."
                      aria-label="Search country"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-8 pr-3 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#703ceb]/40 dark:border-slate-700 dark:bg-[#121218] dark:text-white"
                      autoFocus
                    />
                  </div>
                  <ul
                    role="listbox"
                    aria-label="Countries"
                    className="max-h-56 overflow-y-auto space-y-0.5 pr-1"
                  >
                    {filteredCountries.length === 0 ? (
                      <li className="px-3 py-2 text-xs text-slate-500 dark:text-slate-400">
                        No matching country found.
                      </li>
                    ) : (
                      filteredCountries.map((c) => {
                        const selected = c.code === country;
                        return (
                          <li key={c.code}>
                            <button
                              type="button"
                              role="option"
                              aria-selected={selected}
                              onClick={() => {
                                updateLocalePrefs({ country: c.code });
                                setCountryDropdownOpen(false);
                                setCountrySearch("");
                              }}
                              className={`flex min-h-[38px] w-full items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 text-left text-xs transition cursor-pointer ${
                                selected
                                  ? "bg-[#703ceb] text-white font-semibold"
                                  : "text-slate-800 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                              }`}
                            >
                              <span className="flex items-center gap-2 truncate">
                                <span aria-hidden="true">{c.flag}</span>
                                <span className="truncate">{c.name}</span>
                              </span>
                              <span className={`text-[11px] shrink-0 ${selected ? "text-indigo-100" : "text-slate-500 dark:text-slate-400"}`}>
                                {c.currency}
                              </span>
                            </button>
                          </li>
                        );
                      })
                    )}
                  </ul>
                </div>
              )}
            </div>

            {/* Timezone Selector */}
            <div className="flex flex-col gap-1">
              <label
                htmlFor="settings-timezone"
                className="text-xs font-semibold text-slate-700 dark:text-slate-200"
              >
                Timezone
              </label>
              <select
                id="settings-timezone"
                value={timezone}
                onChange={(e) => updateLocalePrefs({ timezone: e.target.value })}
                className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#703ceb]/40 dark:border-slate-700 dark:bg-[#1a1a22] dark:text-white"
              >
                {!allTimezones.includes(timezone) && (
                  <option value={timezone}>{timezone}</option>
                )}
                {allTimezones.map((tz) => (
                  <option key={tz} value={tz}>
                    {tz}
                  </option>
                ))}
              </select>
            </div>

            {/* Currency Selector */}
            <div className="flex flex-col gap-1">
              <label
                htmlFor="settings-currency"
                className="text-xs font-semibold text-slate-700 dark:text-slate-200"
              >
                Currency
              </label>
              <select
                id="settings-currency"
                value={currency}
                onChange={(e) => updateLocalePrefs({ currency: e.target.value })}
                className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#703ceb]/40 dark:border-slate-700 dark:bg-[#1a1a22] dark:text-white"
              >
                {CURRENCIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.code} ({c.symbol}) — {c.name}
                    {c.decimals === 3 ? " · 3 dec" : ""}
                  </option>
                ))}
              </select>
            </div>

            {/* Date Format */}
            <div className="flex flex-col gap-1">
              <label
                htmlFor="settings-date-format"
                className="text-xs font-semibold text-slate-700 dark:text-slate-200"
              >
                Date Format
              </label>
              <select
                id="settings-date-format"
                value={dateFormat}
                onChange={(e) => updateLocalePrefs({ dateFormat: e.target.value })}
                className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#703ceb]/40 dark:border-slate-700 dark:bg-[#1a1a22] dark:text-white"
              >
                {DATE_FORMATS.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Time Format */}
            <div className="flex flex-col gap-1">
              <label
                htmlFor="settings-time-format"
                className="text-xs font-semibold text-slate-700 dark:text-slate-200"
              >
                Time Format
              </label>
              <select
                id="settings-time-format"
                value={timeFormat}
                onChange={(e) => updateLocalePrefs({ timeFormat: e.target.value })}
                className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#703ceb]/40 dark:border-slate-700 dark:bg-[#1a1a22] dark:text-white"
              >
                {TIME_FORMATS.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col justify-end text-[11px] text-slate-600 dark:text-slate-300 leading-snug pb-1">
              <span>
                Active: <strong>{currencyMeta.code}</strong> ({currencyMeta.decimals} decimals) in{" "}
                <strong>{timezone}</strong>.
              </span>
              <span className="text-slate-500 dark:text-slate-400">
                Changing currency updates display only and never alters saved numbers.
              </span>
            </div>
          </div>
        </div>

        {/* Row 4: Push Notifications Card */}
        <div className="bento-card !p-2.5 sm:!p-3.5 rounded-2xl flex flex-col justify-between shrink-0 hover:border-blue-300/60 dark:hover:border-blue-500/40 transition-all">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
              <div className="w-7 h-7 sm:w-8 sm:h-8 bg-blue-100 dark:bg-blue-500/20 text-blue-600 dark:text-blue-400 rounded-xl flex items-center justify-center shrink-0">
                <Bell className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </div>
              <div className="min-w-0">
                <h3 className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-white leading-tight truncate">
                  Push Notifications
                </h3>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span
                    className={`inline-block w-1.5 h-1.5 rounded-full ${
                      permission === "granted" ? "bg-emerald-500" : "bg-amber-500"
                    }`}
                  />
                  <span className="text-[10px] sm:text-xs text-slate-500 dark:text-slate-400 capitalize">
                    {permission === "granted" ? "Active" : "Prompt required"}
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={requestNotifications}
              disabled={permission === "granted"}
              className="bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-100 dark:disabled:bg-slate-800 disabled:text-slate-400 dark:disabled:text-slate-500 text-white px-2.5 py-1 sm:px-3 sm:py-1 rounded-xl font-semibold transition text-[11px] sm:text-xs shrink-0 cursor-pointer disabled:cursor-default"
            >
              {permission === "granted" ? "Enabled" : "Enable"}
            </button>
          </div>

          {/* Compact 3-Column Toggle Chips */}
          <div className="mt-2 grid grid-cols-3 gap-1.5 sm:gap-2">
            <label className="flex items-center justify-between gap-1 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/80 dark:bg-[#13161a] px-2 py-1.5 text-[11px] sm:text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800/60 transition">
              <span className="truncate">Tasks</span>
              <input
                type="checkbox"
                checked={Boolean(notificationSettings.taskReminders)}
                onChange={(e) => updateNotificationSetting("taskReminders", e.target.checked)}
                className="h-3.5 w-3.5 accent-indigo-600 rounded cursor-pointer shrink-0"
              />
            </label>

            <label className="flex items-center justify-between gap-1 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/80 dark:bg-[#13161a] px-2 py-1.5 text-[11px] sm:text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800/60 transition">
              <span className="truncate">Groceries</span>
              <input
                type="checkbox"
                checked={Boolean(notificationSettings.groceryReminders)}
                onChange={(e) => updateNotificationSetting("groceryReminders", e.target.checked)}
                className="h-3.5 w-3.5 accent-indigo-600 rounded cursor-pointer shrink-0"
              />
            </label>

            <label className="flex items-center justify-between gap-1 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/80 dark:bg-[#13161a] px-2 py-1.5 text-[11px] sm:text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800/60 transition">
              <span className="truncate">Alerts</span>
              <input
                type="checkbox"
                checked={Boolean(notificationSettings.enabled)}
                onChange={(e) => updateNotificationSetting("enabled", e.target.checked)}
                className="h-3.5 w-3.5 accent-indigo-600 rounded cursor-pointer shrink-0"
              />
            </label>
          </div>
        </div>

        {/* Row 3: Session & Logout Card */}
        <div className="bento-card !p-2.5 sm:!p-3.5 rounded-2xl border-rose-200/70 dark:border-rose-900/40 bg-gradient-to-r from-rose-50/40 via-white to-white dark:from-rose-950/20 dark:via-[#121214] dark:to-[#121214] flex flex-col items-stretch gap-3 shrink-0 hover:border-rose-300/80 transition-all shadow-2xs sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-rose-100 dark:bg-rose-500/20 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0 border border-rose-200/60 dark:border-rose-500/30">
              <LogOut className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-white leading-tight truncate">
                {isDemo ? "Demo Session" : "Active Session"}
              </h3>
              <p className="text-[10px] sm:text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                {isDemo ? "Exploring as " : "Signed in as "}
                <span className="font-medium text-slate-700 dark:text-slate-300">{displayName}</span>
                {isDemo && " · Demo data & Sam chat reset on Exit (theme & font size stay saved)."}
              </p>
            </div>
          </div>

          <div className="flex w-full gap-2 sm:w-auto sm:shrink-0">
            {isDemo && (
              <button
                type="button"
                onClick={async () => {
                  await startSupabaseDemoSession(dispatch);
                  setDemoResetDone(true);
                  setTimeout(() => setDemoResetDone(false), 3000);
                }}
                className="inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-xs font-semibold text-amber-800 transition-all hover:bg-amber-100 dark:border-amber-600/40 dark:bg-amber-500/15 dark:text-amber-200 sm:flex-none sm:px-3 sm:py-2 cursor-pointer"
              >
                {demoResetDone ? "Reset!" : "Reset Demo"}
              </button>
            )}
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-rose-600 px-2.5 py-1.5 text-xs font-semibold text-white shadow-xs shadow-rose-600/25 transition-all hover:bg-rose-700 active:scale-95 sm:flex-none sm:px-4 sm:py-2"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>{isDemo ? "Exit Demo" : "Logout"}</span>
            </button>
            {user && !isDemo && (
              <button
                type="button"
                onClick={() => {
                  setDeleteAccountError("");
                  setShowDeleteAccountModal(true);
                }}
                className="inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-rose-300 px-2.5 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-50 dark:border-rose-800 dark:text-rose-300 dark:hover:bg-rose-950/40 sm:flex-none sm:px-3"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete Account
              </button>
            )}
          </div>
        </div>
      </div>

      <nav
        aria-label="Policies"
        className="flex shrink-0 items-center justify-center gap-5 rounded-2xl border border-slate-200/80 bg-white/80 py-2.5 px-4 text-xs sm:text-sm dark:border-slate-800 dark:bg-[#14141a]"
      >
        <Link
          to="/privacy"
          className="font-semibold text-slate-700 transition-colors hover:text-[#703ceb] hover:underline dark:text-slate-200 dark:hover:text-[#c5aefa] py-1"
        >
          Privacy Policy
        </Link>
        <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
        <Link
          to="/delete-account"
          className="font-semibold text-rose-700 transition-colors hover:text-rose-600 hover:underline dark:text-rose-300 dark:hover:text-rose-200 py-1"
        >
          Delete Account
        </Link>
      </nav>

      {showDeleteAccountModal &&
        createPortal(
          <div
            className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
            onClick={(event) => {
              if (!deletingAccount && event.target === event.currentTarget) {
                setShowDeleteAccountModal(false);
                setDeleteAccountError("");
              }
            }}
          >
            <section
              role="dialog"
              aria-modal="true"
              aria-labelledby="delete-account-title"
              className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-800 dark:bg-[#16171b]"
            >
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400">
                  <Trash2 className="h-4 w-4" />
                </div>
                <div>
                  <h2
                    id="delete-account-title"
                    className="text-base font-bold text-slate-900 dark:text-white"
                  >
                    Delete your account?
                  </h2>
                  <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">
                    This permanently deletes your account and all associated data,
                    including tasks, habits, notes, meal plans, grocery lists, and
                    expense entries. This action cannot be undone.
                  </p>
                </div>
              </div>

              {deleteAccountError && (
                <div className="mt-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-300">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{deleteAccountError}</span>
                </div>
              )}

              <div className="mt-6 flex justify-end gap-2">
                <button
                  type="button"
                  disabled={deletingAccount}
                  onClick={() => {
                    setShowDeleteAccountModal(false);
                    setDeleteAccountError("");
                  }}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 disabled:opacity-60 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={deletingAccount}
                  onClick={handleDeleteAccount}
                  className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {deletingAccount ? "Deleting..." : "Permanently Delete"}
                </button>
              </div>
            </section>
          </div>,
          document.body
        )}

      {/* Password Change Modal Overlay */}
      {showPasswordModal &&
        createPortal(
          <div
            className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in"
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                setShowPasswordModal(false);
                setPasswordStatus({ type: "", message: "" });
              }
            }}
          >
            <div className="relative w-full max-w-sm sm:max-w-md bg-white dark:bg-[#16171b] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-2xl animate-scale-up">
              {/* Modal Header */}
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800/80">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-indigo-100 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                    <LockKeyhole className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white leading-tight">
                      Change Password
                    </h3>
                    <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">
                      Update your account security
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShowPasswordModal(false);
                    setPasswordStatus({ type: "", message: "" });
                  }}
                  className="w-7 h-7 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center transition cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Password Form */}
              <form onSubmit={handlePasswordChange} className="mt-3.5 space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    New Password
                  </label>
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Enter at least 6 characters"
                    className="w-full bg-slate-50 dark:bg-[#1f2024] border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs sm:text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                    autoFocus
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Confirm Password
                  </label>
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Repeat new password"
                    className="w-full bg-slate-50 dark:bg-[#1f2024] border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs sm:text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                  />
                </div>

                {passwordStatus.message && (
                  <div
                    className={`flex items-center gap-2 text-xs rounded-xl border px-3 py-2 ${
                      passwordStatus.type === "success"
                        ? "bg-emerald-50 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/20 text-emerald-600 dark:text-emerald-400"
                        : "bg-rose-50 dark:bg-rose-500/10 border-rose-200 dark:border-rose-500/20 text-rose-600 dark:text-rose-400"
                    }`}
                  >
                    {passwordStatus.type === "success" ? (
                      <Check className="w-3.5 h-3.5 shrink-0" />
                    ) : (
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    )}
                    <span>{passwordStatus.message}</span>
                  </div>
                )}

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowPasswordModal(false);
                      setPasswordStatus({ type: "", message: "" });
                    }}
                    className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={changingPassword}
                    className="px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white text-xs font-semibold shadow-xs disabled:opacity-60 transition cursor-pointer"
                  >
                    {changingPassword ? "Updating..." : "Update Password"}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}