// src/utils/localeData.js
// Global country, timezone, currency, date/time formatting helpers for Minddo.

export const COUNTRIES = [
  { code: "AE", name: "United Arab Emirates", flag: "🇦🇪", timezone: "Asia/Dubai", currency: "AED", locale: "en-AE" },
  { code: "IN", name: "India", flag: "🇮🇳", timezone: "Asia/Kolkata", currency: "INR", locale: "en-IN" },
  { code: "SA", name: "Saudi Arabia", flag: "🇸🇦", timezone: "Asia/Riyadh", currency: "SAR", locale: "en-SA" },
  { code: "QA", name: "Qatar", flag: "🇶🇦", timezone: "Asia/Qatar", currency: "QAR", locale: "en-QA" },
  { code: "KW", name: "Kuwait", flag: "🇰🇼", timezone: "Asia/Kuwait", currency: "KWD", locale: "en-KW" },
  { code: "OM", name: "Oman", flag: "🇴🇲", timezone: "Asia/Muscat", currency: "OMR", locale: "en-OM" },
  { code: "BH", name: "Bahrain", flag: "🇧🇭", timezone: "Asia/Bahrain", currency: "BHD", locale: "en-BH" },
  { code: "PK", name: "Pakistan", flag: "🇵🇰", timezone: "Asia/Karachi", currency: "PKR", locale: "en-PK" },
  { code: "BD", name: "Bangladesh", flag: "🇧🇩", timezone: "Asia/Dhaka", currency: "BDT", locale: "en-BD" },
  { code: "PH", name: "Philippines", flag: "🇵🇭", timezone: "Asia/Manila", currency: "PHP", locale: "en-PH" },
  { code: "GB", name: "United Kingdom", flag: "🇬🇧", timezone: "Europe/London", currency: "GBP", locale: "en-GB" },
  { code: "US", name: "United States", flag: "🇺🇸", timezone: "America/New_York", currency: "USD", locale: "en-US" },
  { code: "CA", name: "Canada", flag: "🇨🇦", timezone: "America/Toronto", currency: "CAD", locale: "en-CA" },
  { code: "AU", name: "Australia", flag: "🇦🇺", timezone: "Australia/Sydney", currency: "AUD", locale: "en-AU" },
  { code: "NZ", name: "New Zealand", flag: "🇳🇿", timezone: "Pacific/Auckland", currency: "NZD", locale: "en-NZ" },
  { code: "SG", name: "Singapore", flag: "🇸🇬", timezone: "Asia/Singapore", currency: "SGD", locale: "en-SG" },
  { code: "MY", name: "Malaysia", flag: "🇲🇾", timezone: "Asia/Kuala_Lumpur", currency: "MYR", locale: "en-MY" },
  { code: "ID", name: "Indonesia", flag: "🇮🇩", timezone: "Asia/Jakarta", currency: "IDR", locale: "en-ID" },
  { code: "LK", name: "Sri Lanka", flag: "🇱🇰", timezone: "Asia/Colombo", currency: "LKR", locale: "en-LK" },
  { code: "NP", name: "Nepal", flag: "🇳🇵", timezone: "Asia/Kathmandu", currency: "NPR", locale: "en-NP" },
  { code: "EG", name: "Egypt", flag: "🇪🇬", timezone: "Africa/Cairo", currency: "EGP", locale: "en-EG" },
  { code: "JO", name: "Jordan", flag: "🇯🇴", timezone: "Asia/Amman", currency: "JOD", locale: "en-JO" },
  { code: "TR", name: "Turkey", flag: "🇹🇷", timezone: "Europe/Istanbul", currency: "TRY", locale: "tr-TR" },
  { code: "DE", name: "Germany", flag: "🇩🇪", timezone: "Europe/Berlin", currency: "EUR", locale: "de-DE" },
  { code: "FR", name: "France", flag: "🇫🇷", timezone: "Europe/Paris", currency: "EUR", locale: "fr-FR" },
  { code: "ES", name: "Spain", flag: "🇪🇸", timezone: "Europe/Madrid", currency: "EUR", locale: "es-ES" },
  { code: "IT", name: "Italy", flag: "🇮🇹", timezone: "Europe/Rome", currency: "EUR", locale: "it-IT" },
  { code: "NL", name: "Netherlands", flag: "🇳🇱", timezone: "Europe/Amsterdam", currency: "EUR", locale: "nl-NL" },
  { code: "IE", name: "Ireland", flag: "🇮🇪", timezone: "Europe/Dublin", currency: "EUR", locale: "en-IE" },
  { code: "CH", name: "Switzerland", flag: "🇨🇭", timezone: "Europe/Zurich", currency: "CHF", locale: "de-CH" },
  { code: "SE", name: "Sweden", flag: "🇸🇪", timezone: "Europe/Stockholm", currency: "SEK", locale: "sv-SE" },
  { code: "NO", name: "Norway", flag: "🇳🇴", timezone: "Europe/Oslo", currency: "NOK", locale: "nb-NO" },
  { code: "DK", name: "Denmark", flag: "🇩🇰", timezone: "Europe/Copenhagen", currency: "DKK", locale: "da-DK" },
  { code: "PL", name: "Poland", flag: "🇵🇱", timezone: "Europe/Warsaw", currency: "PLN", locale: "pl-PL" },
  { code: "JP", name: "Japan", flag: "🇯🇵", timezone: "Asia/Tokyo", currency: "JPY", locale: "ja-JP" },
  { code: "KR", name: "South Korea", flag: "🇰🇷", timezone: "Asia/Seoul", currency: "KRW", locale: "ko-KR" },
  { code: "CN", name: "China", flag: "🇨🇳", timezone: "Asia/Shanghai", currency: "CNY", locale: "zh-CN" },
  { code: "HK", name: "Hong Kong", flag: "🇭🇰", timezone: "Asia/Hong_Kong", currency: "HKD", locale: "en-HK" },
  { code: "TH", name: "Thailand", flag: "🇹🇭", timezone: "Asia/Bangkok", currency: "THB", locale: "th-TH" },
  { code: "VN", name: "Vietnam", flag: "🇻🇳", timezone: "Asia/Ho_Chi_Minh", currency: "VND", locale: "vi-VN" },
  { code: "ZA", name: "South Africa", flag: "🇿🇦", timezone: "Africa/Johannesburg", currency: "ZAR", locale: "en-ZA" },
  { code: "NG", name: "Nigeria", flag: "🇳🇬", timezone: "Africa/Lagos", currency: "NGN", locale: "en-NG" },
  { code: "KE", name: "Kenya", flag: "🇰🇪", timezone: "Africa/Nairobi", currency: "KES", locale: "en-KE" },
  { code: "BR", name: "Brazil", flag: "🇧🇷", timezone: "America/Sao_Paulo", currency: "BRL", locale: "pt-BR" },
  { code: "MX", name: "Mexico", flag: "🇲🇽", timezone: "America/Mexico_City", currency: "MXN", locale: "es-MX" },
  { code: "AR", name: "Argentina", flag: "🇦🇷", timezone: "America/Argentina/Buenos_Aires", currency: "ARS", locale: "es-AR" },
];

export const CURRENCIES = [
  { code: "AED", name: "UAE Dirham", symbol: "AED", decimals: 2 },
  { code: "INR", name: "Indian Rupee", symbol: "₹", decimals: 2 },
  { code: "SAR", name: "Saudi Riyal", symbol: "SAR", decimals: 2 },
  { code: "QAR", name: "Qatari Riyal", symbol: "QAR", decimals: 2 },
  { code: "KWD", name: "Kuwaiti Dinar", symbol: "KWD", decimals: 3 },
  { code: "OMR", name: "Omani Rial", symbol: "OMR", decimals: 3 },
  { code: "BHD", name: "Bahraini Dinar", symbol: "BHD", decimals: 3 },
  { code: "PKR", name: "Pakistani Rupee", symbol: "Rs", decimals: 2 },
  { code: "BDT", name: "Bangladeshi Taka", symbol: "৳", decimals: 2 },
  { code: "PHP", name: "Philippine Peso", symbol: "₱", decimals: 2 },
  { code: "GBP", name: "British Pound", symbol: "£", decimals: 2 },
  { code: "USD", name: "US Dollar", symbol: "$", decimals: 2 },
  { code: "CAD", name: "Canadian Dollar", symbol: "CA$", decimals: 2 },
  { code: "AUD", name: "Australian Dollar", symbol: "A$", decimals: 2 },
  { code: "EUR", name: "Euro", symbol: "€", decimals: 2 },
  { code: "NZD", name: "New Zealand Dollar", symbol: "NZ$", decimals: 2 },
  { code: "SGD", name: "Singapore Dollar", symbol: "S$", decimals: 2 },
  { code: "MYR", name: "Malaysian Ringgit", symbol: "RM", decimals: 2 },
  { code: "IDR", name: "Indonesian Rupiah", symbol: "Rp", decimals: 0 },
  { code: "LKR", name: "Sri Lankan Rupee", symbol: "Rs", decimals: 2 },
  { code: "NPR", name: "Nepalese Rupee", symbol: "Rs", decimals: 2 },
  { code: "EGP", name: "Egyptian Pound", symbol: "E£", decimals: 2 },
  { code: "JOD", name: "Jordanian Dinar", symbol: "JOD", decimals: 3 },
  { code: "TRY", name: "Turkish Lira", symbol: "₺", decimals: 2 },
  { code: "CHF", name: "Swiss Franc", symbol: "CHF", decimals: 2 },
  { code: "SEK", name: "Swedish Krona", symbol: "kr", decimals: 2 },
  { code: "NOK", name: "Norwegian Krone", symbol: "kr", decimals: 2 },
  { code: "DKK", name: "Danish Krone", symbol: "kr", decimals: 2 },
  { code: "PLN", name: "Polish Zloty", symbol: "zł", decimals: 2 },
  { code: "JPY", name: "Japanese Yen", symbol: "¥", decimals: 0 },
  { code: "KRW", name: "South Korean Won", symbol: "₩", decimals: 0 },
  { code: "CNY", name: "Chinese Yuan", symbol: "¥", decimals: 2 },
  { code: "HKD", name: "Hong Kong Dollar", symbol: "HK$", decimals: 2 },
  { code: "THB", name: "Thai Baht", symbol: "฿", decimals: 2 },
  { code: "VND", name: "Vietnamese Dong", symbol: "₫", decimals: 0 },
  { code: "ZAR", name: "South African Rand", symbol: "R", decimals: 2 },
  { code: "NGN", name: "Nigerian Naira", symbol: "₦", decimals: 2 },
  { code: "KES", name: "Kenyan Shilling", symbol: "KSh", decimals: 2 },
  { code: "BRL", name: "Brazilian Real", symbol: "R$", decimals: 2 },
  { code: "MXN", name: "Mexican Peso", symbol: "MX$", decimals: 2 },
  { code: "ARS", name: "Argentine Peso", symbol: "AR$", decimals: 2 },
];

export const DATE_FORMATS = [
  { id: "DD MMM YYYY", label: "27 Dec 2026 (DD MMM YYYY)" },
  { id: "DD/MM/YYYY", label: "27/12/2026 (DD/MM/YYYY)" },
  { id: "MM/DD/YYYY", label: "12/27/2026 (MM/DD/YYYY)" },
];

export const TIME_FORMATS = [
  { id: "12h", label: "12-hour (2:30 PM)" },
  { id: "24h", label: "24-hour (14:30)" },
];

export function getAllTimezones() {
  const curated = Array.from(new Set(COUNTRIES.map((c) => c.timezone)));
  try {
    if (typeof Intl !== "undefined" && typeof Intl.supportedValuesOf === "function") {
      const supported = Intl.supportedValuesOf("timeZone");
      return Array.from(new Set([...curated, ...supported]));
    }
  } catch {
    // ignore
  }
  return curated;
}

export function getCountryByCode(code) {
  return COUNTRIES.find((c) => c.code === code) || COUNTRIES[0];
}

export function getCurrencyMeta(code = "AED") {
  const upper = String(code || "AED").toUpperCase();
  return CURRENCIES.find((c) => c.code === upper) || { code: upper, name: upper, symbol: upper, decimals: 2 };
}

export const DEMO_LOCALE_DEFAULTS = {
  country: "AE",
  timezone: "Asia/Dubai",
  currency: "AED",
  locale: "en-AE",
  dateFormat: "DD MMM YYYY",
  timeFormat: "12h",
};

/**
 * Detects initial regional preferences from the browser Intl API so users
 * outside the UAE are never forced into AED / Asia/Dubai.
 */
export function detectBrowserLocaleDefaults() {
  try {
    const resolvedTz = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
    const browserLang = (typeof navigator !== "undefined" && navigator.language) || "en-US";
    const regionPart = browserLang.includes("-") ? browserLang.split("-")[1].toUpperCase() : "";

    // 1. Exact timezone match first
    const byTz = COUNTRIES.find((c) => c.timezone === resolvedTz);
    if (byTz) {
      return {
        country: byTz.code,
        timezone: resolvedTz,
        currency: byTz.currency,
        locale: byTz.locale,
        dateFormat: byTz.code === "US" ? "MM/DD/YYYY" : "DD MMM YYYY",
        timeFormat: byTz.code === "US" ? "12h" : "12h",
      };
    }

    // 2. Fallback to browser language region
    const byRegion = regionPart ? COUNTRIES.find((c) => c.code === regionPart) : null;
    if (byRegion) {
      return {
        country: byRegion.code,
        timezone: resolvedTz || byRegion.timezone,
        currency: byRegion.currency,
        locale: byRegion.locale,
        dateFormat: byRegion.code === "US" ? "MM/DD/YYYY" : "DD MMM YYYY",
        timeFormat: "12h",
      };
    }
  } catch {
    // ignore Intl lookup errors
  }

  return {
    country: "US",
    timezone: "UTC",
    currency: "USD",
    locale: "en-US",
    dateFormat: "DD MMM YYYY",
    timeFormat: "12h",
  };
}

/**
 * Formats an amount using Intl.NumberFormat with the user's currency & locale.
 * Supports 3 decimals for KWD / OMR / BHD / JOD, 0 for JPY / KRW / IDR / VND.
 */
export function formatMoney(amount, currencyCode = "AED", locale = "en-US", options = {}) {
  const num = Number(amount);
  const safeVal = Number.isFinite(num) ? num : 0;
  const meta = getCurrencyMeta(currencyCode);
  const { minimumFractionDigits = meta.decimals, maximumFractionDigits = meta.decimals, compact = false } = options;

  try {
    return new Intl.NumberFormat(locale || "en-US", {
      style: "currency",
      currency: meta.code,
      notation: compact ? "compact" : "standard",
      minimumFractionDigits: compact ? 0 : minimumFractionDigits,
      maximumFractionDigits: compact ? 1 : maximumFractionDigits,
    }).format(safeVal);
  } catch {
    return `${meta.symbol} ${safeVal.toFixed(meta.decimals)}`;
  }
}

/**
 * Returns today's calendar date (YYYY-MM-DD) strictly in the user's selected timezone.
 */
export function getTodayInTimezone(timezone = "UTC", referenceDate = new Date()) {
  try {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: timezone || "UTC",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(referenceDate);
    const y = parts.find((p) => p.type === "year")?.value;
    const m = parts.find((p) => p.type === "month")?.value;
    const d = parts.find((p) => p.type === "day")?.value;
    if (y && m && d) return `${y}-${m}-${d}`;
  } catch {
    // invalid timezone fallback
  }
  const y = referenceDate.getFullYear();
  const m = String(referenceDate.getMonth() + 1).padStart(2, "0");
  const d = String(referenceDate.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/**
 * Returns the hour (0-23) in the user's selected timezone for accurate greetings.
 */
export function getHourInTimezone(timezone = "UTC", referenceDate = new Date()) {
  try {
    const hourStr = new Intl.DateTimeFormat("en-US", {
      timeZone: timezone || "UTC",
      hour: "2-digit",
      hour12: false,
    }).format(referenceDate);
    const h = parseInt(hourStr, 10);
    return Number.isNaN(h) ? referenceDate.getHours() : h % 24;
  } catch {
    return referenceDate.getHours();
  }
}

/**
 * Returns short weekday name (Mon, Tue, ..., Sun) in the user's timezone.
 */
export function getWeekdayShortInTimezone(timezone = "UTC", referenceDate = new Date()) {
  try {
    return new Intl.DateTimeFormat("en-US", {
      timeZone: timezone || "UTC",
      weekday: "short",
    }).format(referenceDate);
  } catch {
    return ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][referenceDate.getDay()];
  }
}

/**
 * Formats a date using the user's timezone & dateFormat preference.
 */
export function formatDateInTimezone(dateInput, timezone = "UTC", dateFormat = "DD MMM YYYY") {
  if (!dateInput) return "";
  let d;
  if (typeof dateInput === "string" && /^\d{4}-\d{2}-\d{2}$/.test(dateInput.trim())) {
    const [y, m, day] = dateInput.trim().split("-").map(Number);
    d = new Date(Date.UTC(y, m - 1, day, 12, 0, 0));
  } else {
    d = new Date(dateInput);
  }
  if (Number.isNaN(d.getTime())) return "";

  try {
    if (dateFormat === "DD/MM/YYYY") {
      return new Intl.DateTimeFormat("en-GB", {
        timeZone: timezone || "UTC",
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      }).format(d);
    }
    if (dateFormat === "MM/DD/YYYY") {
      return new Intl.DateTimeFormat("en-US", {
        timeZone: timezone || "UTC",
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      }).format(d);
    }
    return new Intl.DateTimeFormat("en-GB", {
      timeZone: timezone || "UTC",
      day: "2-digit",
      month: "short",
      year: "numeric",
    }).format(d);
  } catch {
    return d.toISOString().slice(0, 10);
  }
}

/**
 * Formats a timestamp's time using the user's timezone & 12h/24h preference.
 */
export function formatTimeInTimezone(dateInput, timezone = "UTC", timeFormat = "12h") {
  if (!dateInput) return "";
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return "";
  try {
    return new Intl.DateTimeFormat("en-US", {
      timeZone: timezone || "UTC",
      hour: "2-digit",
      minute: "2-digit",
      hour12: timeFormat !== "24h",
    }).format(d);
  } catch {
    return d.toTimeString().slice(0, 5);
  }
}
