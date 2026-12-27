import { createContext, useContext, useState, useEffect, useCallback, useMemo } from "react";
import { supabase, isSupabaseConfigured, getCurrentUser } from "./supabase";
import { isDemoMode } from "./demo/demoSession";
import {
  DEMO_LOCALE_DEFAULTS,
  detectBrowserLocaleDefaults,
  formatMoney as formatMoneyUtil,
  formatDateInTimezone,
  formatTimeInTimezone,
  getCountryByCode,
  getCurrencyMeta,
  getHourInTimezone,
  getTodayInTimezone,
  getWeekdayShortInTimezone,
} from "./utils/localeData";

const REAL_STORAGE_KEY = "minddo.localePrefs";
const DEMO_STORAGE_KEY = "tm.demo.localePrefs";

const LocaleContext = createContext(null);

function readSavedPrefs(isDemo) {
  try {
    const key = isDemo ? DEMO_STORAGE_KEY : REAL_STORAGE_KEY;
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.currency && parsed.timezone) {
        return parsed;
      }
    }
  } catch {
    // ignore storage errors
  }
  return isDemo ? { ...DEMO_LOCALE_DEFAULTS } : detectBrowserLocaleDefaults();
}

export function LocaleProvider({ children }) {
  const [prefs, setPrefs] = useState(() => readSavedPrefs(isDemoMode()));
  const [currencyNotice, setCurrencyNotice] = useState("");
  const [syncWarning, setSyncWarning] = useState("");

  // Sync from Supabase profile (or reset to demo defaults when switching modes)
  const syncLocaleFromProfile = useCallback(async () => {
    const demo = isDemoMode();
    if (demo) {
      setPrefs(readSavedPrefs(true));
      return;
    }

    if (!isSupabaseConfigured || !supabase) return;
    try {
      const user = await getCurrentUser();
      if (!user) return;
      const { data, error } = await supabase
        .from("profiles")
        .select("country, timezone, currency, date_format, time_format")
        .eq("id", user.id)
        .maybeSingle();

      // Gracefully ignore missing columns if migration hasn't been run yet
      if (error) {
        if (error.code === "42703" || /column/i.test(error.message || "")) {
          console.debug("Locale columns not yet added to profiles table; using local preferences.");
        }
        return;
      }

      if (data && (data.country || data.timezone || data.currency)) {
        const merged = {
          ...readSavedPrefs(false),
          ...(data.country ? { country: data.country } : {}),
          ...(data.timezone ? { timezone: data.timezone } : {}),
          ...(data.currency ? { currency: data.currency } : {}),
          ...(data.date_format ? { dateFormat: data.date_format } : {}),
          ...(data.time_format ? { timeFormat: data.time_format } : {}),
        };
        if (data.country) {
          const c = getCountryByCode(data.country);
          if (c?.locale) merged.locale = c.locale;
        }
        setPrefs(merged);
        try {
          localStorage.setItem(REAL_STORAGE_KEY, JSON.stringify(merged));
        } catch {
          // ignore
        }
      }
    } catch {
      // non-fatal
    }
  }, []);

  useEffect(() => {
    syncLocaleFromProfile();
  }, [syncLocaleFromProfile]);

  const updateLocalePrefs = useCallback(
    async (partial = {}) => {
      const demo = isDemoMode();
      let prevCurrency = prefs.currency;
      let nextPrefs = { ...prefs, ...partial };

      if (partial.country && !partial.currency && !partial.timezone) {
        const countryMeta = getCountryByCode(partial.country);
        nextPrefs = {
          ...nextPrefs,
          timezone: countryMeta.timezone,
          currency: countryMeta.currency,
          locale: countryMeta.locale,
        };
      } else if (partial.country) {
        const countryMeta = getCountryByCode(partial.country);
        nextPrefs.locale = countryMeta.locale;
      }

      setPrefs(nextPrefs);

      if (nextPrefs.currency && nextPrefs.currency !== prevCurrency) {
        setCurrencyNotice(
          `Currency changed to ${nextPrefs.currency}. Existing amounts will display in ${nextPrefs.currency} without conversion.`
        );
      }

      try {
        localStorage.setItem(demo ? DEMO_STORAGE_KEY : REAL_STORAGE_KEY, JSON.stringify(nextPrefs));
      } catch {
        // ignore storage errors
      }

      // Persist to Supabase only for real accounts (demo resets cleanly on Exit Demo)
      if (!demo && isSupabaseConfigured && supabase) {
        try {
          const user = await getCurrentUser();
          if (user) {
            const { error } = await supabase
              .from("profiles")
              .update({
                country: nextPrefs.country,
                timezone: nextPrefs.timezone,
                currency: nextPrefs.currency,
                date_format: nextPrefs.dateFormat,
                time_format: nextPrefs.timeFormat,
                updated_at: new Date().toISOString(),
              })
              .eq("id", user.id);
            if (error) {
              if (error.code === "42703" || /column/i.test(error.message || "")) {
                setSyncWarning(
                  "Saved locally. Run supabase_locale_migration.sql in Supabase to sync regional settings across devices."
                );
              } else {
                console.warn("Failed to persist locale prefs to Supabase:", error.message);
              }
            } else {
              setSyncWarning("");
            }
          }
        } catch {
          // non-fatal
        }
      }
    },
    [prefs]
  );

  const resetDemoLocale = useCallback(() => {
    try {
      localStorage.removeItem(DEMO_STORAGE_KEY);
    } catch {
      // ignore
    }
    setPrefs(readSavedPrefs(false));
    setCurrencyNotice("");
  }, []);

  const activateDemoLocale = useCallback(() => {
    try {
      localStorage.removeItem(DEMO_STORAGE_KEY);
    } catch {
      // ignore
    }
    setPrefs({ ...DEMO_LOCALE_DEFAULTS });
    setCurrencyNotice("");
  }, []);

  const currencyMeta = useMemo(() => getCurrencyMeta(prefs.currency), [prefs.currency]);
  const countryMeta = useMemo(() => getCountryByCode(prefs.country), [prefs.country]);

  const formatMoney = useCallback(
    (amount, overrideCurrency, options) =>
      formatMoneyUtil(amount, overrideCurrency || prefs.currency, prefs.locale || countryMeta.locale, options),
    [prefs.currency, prefs.locale, countryMeta.locale]
  );

  const getToday = useCallback(
    (refDate = new Date()) => getTodayInTimezone(prefs.timezone, refDate),
    [prefs.timezone]
  );

  const getHour = useCallback(
    (refDate = new Date()) => getHourInTimezone(prefs.timezone, refDate),
    [prefs.timezone]
  );

  const getWeekdayShort = useCallback(
    (refDate = new Date()) => getWeekdayShortInTimezone(prefs.timezone, refDate),
    [prefs.timezone]
  );

  const formatDate = useCallback(
    (dateInput, overrideFormat) =>
      formatDateInTimezone(dateInput, prefs.timezone, overrideFormat || prefs.dateFormat),
    [prefs.timezone, prefs.dateFormat]
  );

  const formatTime = useCallback(
    (dateInput, overrideFormat) =>
      formatTimeInTimezone(dateInput, prefs.timezone, overrideFormat || prefs.timeFormat),
    [prefs.timezone, prefs.timeFormat]
  );

  const value = useMemo(
    () => ({
      ...prefs,
      countryMeta,
      currencyMeta,
      currencyNotice,
      clearCurrencyNotice: () => setCurrencyNotice(""),
      syncWarning,
      updateLocalePrefs,
      syncLocaleFromProfile,
      resetDemoLocale,
      activateDemoLocale,
      formatMoney,
      getToday,
      getHour,
      getWeekdayShort,
      formatDate,
      formatTime,
    }),
    [
      prefs,
      countryMeta,
      currencyMeta,
      currencyNotice,
      syncWarning,
      updateLocalePrefs,
      syncLocaleFromProfile,
      resetDemoLocale,
      activateDemoLocale,
      formatMoney,
      getToday,
      getHour,
      getWeekdayShort,
      formatDate,
      formatTime,
    ]
  );

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useLocale() {
  const ctx = useContext(LocaleContext);
  if (!ctx) {
    const fallback = detectBrowserLocaleDefaults();
    return {
      ...fallback,
      countryMeta: getCountryByCode(fallback.country),
      currencyMeta: getCurrencyMeta(fallback.currency),
      currencyNotice: "",
      clearCurrencyNotice: () => {},
      syncWarning: "",
      updateLocalePrefs: () => {},
      syncLocaleFromProfile: () => {},
      resetDemoLocale: () => {},
      activateDemoLocale: () => {},
      formatMoney: (amt, cur, opts) => formatMoneyUtil(amt, cur || fallback.currency, fallback.locale, opts),
      getToday: (d = new Date()) => getTodayInTimezone(fallback.timezone, d),
      getHour: (d = new Date()) => getHourInTimezone(fallback.timezone, d),
      getWeekdayShort: (d = new Date()) => getWeekdayShortInTimezone(fallback.timezone, d),
      formatDate: (d, f) => formatDateInTimezone(d, fallback.timezone, f || fallback.dateFormat),
      formatTime: (d, f) => formatTimeInTimezone(d, fallback.timezone, f || fallback.timeFormat),
    };
  }
  return ctx;
}
