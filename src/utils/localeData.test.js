import test from "node:test";
import assert from "node:assert/strict";
import {
  COUNTRIES,
  CURRENCIES,
  DEMO_LOCALE_DEFAULTS,
  getCountryByCode,
  getCurrencyMeta,
  formatMoney,
  getTodayInTimezone,
  getHourInTimezone,
  getWeekdayShortInTimezone,
  formatDateInTimezone,
  formatTimeInTimezone,
} from "./localeData.js";

test("includes required GCC, South Asia, SEA, and Western countries", () => {
  const codes = new Set(COUNTRIES.map((c) => c.code));
  for (const code of ["AE", "IN", "SA", "QA", "KW", "OM", "BH", "PK", "BD", "PH", "GB", "US", "CA", "AU"]) {
    assert.ok(codes.has(code), `Missing country code: ${code}`);
  }
});

test("demo defaults remain AE / Asia/Dubai / AED", () => {
  assert.equal(DEMO_LOCALE_DEFAULTS.country, "AE");
  assert.equal(DEMO_LOCALE_DEFAULTS.timezone, "Asia/Dubai");
  assert.equal(DEMO_LOCALE_DEFAULTS.currency, "AED");
});

test("currency metadata honors 3 decimals for KWD, OMR, BHD and 0 decimals for JPY", () => {
  assert.equal(getCurrencyMeta("KWD").decimals, 3);
  assert.equal(getCurrencyMeta("OMR").decimals, 3);
  assert.equal(getCurrencyMeta("BHD").decimals, 3);
  assert.equal(getCurrencyMeta("JPY").decimals, 0);
  assert.equal(getCurrencyMeta("INR").decimals, 2);
  assert.equal(getCurrencyMeta("USD").decimals, 2);
  assert.equal(getCurrencyMeta("AED").decimals, 2);
  assert.ok(CURRENCIES.length >= 30);
});

test("formatMoney formats UAE AED, India INR, USA USD, and Kuwait KWD accurately", () => {
  const aed = formatMoney(1200, "AED", "en-AE");
  assert.match(aed, /1,200\.00/);
  assert.match(aed, /AED|د\.إ/);

  const inr = formatMoney(1200, "INR", "en-IN");
  assert.match(inr, /₹/);
  assert.match(inr, /1,200\.00/);

  const usd = formatMoney(1200, "USD", "en-US");
  assert.equal(usd, "$1,200.00");

  const kwd = formatMoney(12.5, "KWD", "en-KW");
  assert.match(kwd, /12\.500/);
});

test("getTodayInTimezone resolves date boundaries across Dubai, Kolkata, and New York", () => {
  // 2026-12-27T02:30:00Z:
  //   New York (EST, UTC-5): 2026-12-26 21:30
  //   Dubai (GST, UTC+4):    2026-12-27 06:30
  //   Kolkata (IST, UTC+5:30): 2026-12-27 08:00
  const instant = new Date("2026-12-27T02:30:00Z");

  assert.equal(getTodayInTimezone("America/New_York", instant), "2026-12-26");
  assert.equal(getTodayInTimezone("Asia/Dubai", instant), "2026-12-27");
  assert.equal(getTodayInTimezone("Asia/Kolkata", instant), "2026-12-27");

  assert.equal(getHourInTimezone("America/New_York", instant), 21);
  assert.equal(getHourInTimezone("Asia/Dubai", instant), 6);
  assert.equal(getHourInTimezone("Asia/Kolkata", instant), 8);

  assert.equal(getWeekdayShortInTimezone("America/New_York", instant), "Sat");
  assert.equal(getWeekdayShortInTimezone("Asia/Dubai", instant), "Sun");
});

test("formatDateInTimezone and formatTimeInTimezone honor format preferences", () => {
  const instant = new Date("2026-12-27T10:30:00Z"); // Dubai 14:30, NY 05:30
  assert.equal(formatDateInTimezone("2026-12-27", "Asia/Dubai", "DD/MM/YYYY"), "27/12/2026");
  assert.equal(formatDateInTimezone("2026-12-27", "America/New_York", "MM/DD/YYYY"), "12/27/2026");
  assert.match(formatDateInTimezone("2026-12-27", "Asia/Dubai", "DD MMM YYYY"), /27 Dec 2026/);

  assert.match(formatTimeInTimezone(instant, "Asia/Dubai", "24h"), /14:30/);
  assert.match(formatTimeInTimezone(instant, "Asia/Dubai", "12h"), /02:30\s*PM|2:30\s*PM/i);
  assert.match(formatTimeInTimezone(instant, "America/New_York", "12h"), /05:30\s*AM|5:30\s*AM/i);
});

test("getCountryByCode returns India/USA metadata cleanly", () => {
  const india = getCountryByCode("IN");
  assert.equal(india.currency, "INR");
  assert.equal(india.timezone, "Asia/Kolkata");

  const usa = getCountryByCode("US");
  assert.equal(usa.currency, "USD");
  assert.equal(usa.timezone, "America/New_York");
});
