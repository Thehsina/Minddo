import { useState, useMemo } from "react";
import { CalendarCheck2, Flame, Sparkles, ArrowRight, X, Globe } from "lucide-react";
import { useLocale } from "../LocaleContext";
import { COUNTRIES, CURRENCIES, getAllTimezones } from "../utils/localeData";

export const ONBOARDING_STORAGE_KEY = "minddo.onboarding.completed";

const STEPS = [
  {
    icon: CalendarCheck2,
    accent: "from-[#703ceb] to-[#8c56f2]",
    title: "Plan your day",
    description:
      "Capture tasks, check deadlines on your calendar, and plan weekly meals & groceries in one calm workspace.",
  },
  {
    icon: Flame,
    accent: "from-teal-500 to-emerald-500",
    title: "Build habits",
    description:
      "Track daily routines with one tap, see your real weekly progress, and celebrate every streak as it grows.",
  },
  {
    icon: Sparkles,
    accent: "from-[#703ceb] to-teal-500",
    title: "Ask Sam AI",
    description:
      "Add tasks, organize groceries, get meal ideas, or check your budget simply by typing or speaking to Sam.",
  },
];

export function hasCompletedOnboarding() {
  try {
    return localStorage.getItem(ONBOARDING_STORAGE_KEY) === "true";
  } catch {
    return true;
  }
}

export function markOnboardingCompleted() {
  try {
    localStorage.setItem(ONBOARDING_STORAGE_KEY, "true");
  } catch {
    // ignore storage errors
  }
}

export default function OnboardingModal({ onComplete }) {
  const [step, setStep] = useState(0);
  const { country, timezone, currency, updateLocalePrefs } = useLocale();
  const timezones = useMemo(() => getAllTimezones(), []);
  const current = STEPS[step];
  const Icon = current.icon;
  const isLast = step === STEPS.length - 1;

  const finish = () => {
    markOnboardingCompleted();
    if (onComplete) onComplete();
  };

  return (
    <div
      className="fixed inset-0 z-[9990] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm animate-fade-in-up"
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-title"
    >
      <div className="relative w-full max-w-sm rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-[#141418]">
        <button
          type="button"
          onClick={finish}
          aria-label="Skip onboarding"
          className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="mt-4 flex flex-col items-center text-center">
          <div
            className={`mb-5 flex h-20 w-20 items-center justify-center rounded-3xl bg-gradient-to-br ${current.accent} text-white shadow-lg shadow-[#703ceb]/25`}
          >
            <Icon className="h-10 w-10" aria-hidden="true" />
          </div>

          <span className="mb-1 text-xs font-bold uppercase tracking-wider text-[#703ceb] dark:text-[#a782f7]">
            Step {step + 1} of {STEPS.length}
          </span>
          <h2
            id="onboarding-title"
            className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white"
          >
            {current.title}
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            {current.description}
          </p>
        </div>

        {step === 0 && (
          <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 p-3 text-left dark:border-slate-800 dark:bg-[#1a1a22]">
            <div className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-teal-700 dark:text-teal-300">
              <Globe className="h-3.5 w-3.5" aria-hidden="true" />
              Detected Region (confirm or change)
            </div>
            <div className="grid grid-cols-1 gap-2">
              <label className="flex flex-col gap-0.5 text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                Country
                <select
                  value={country}
                  onChange={(e) => updateLocalePrefs({ country: e.target.value })}
                  className="min-h-[38px] rounded-xl border border-slate-200 bg-white px-2.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-[#121218] dark:text-white"
                >
                  {COUNTRIES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.flag} {c.name} ({c.currency})
                    </option>
                  ))}
                </select>
              </label>
              <div className="grid grid-cols-2 gap-2">
                <label className="flex flex-col gap-0.5 text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                  Currency
                  <select
                    value={currency}
                    onChange={(e) => updateLocalePrefs({ currency: e.target.value })}
                    className="min-h-[38px] rounded-xl border border-slate-200 bg-white px-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-[#121218] dark:text-white"
                  >
                    {CURRENCIES.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.code} ({c.symbol})
                      </option>
                    ))}
                  </select>
                </label>
                <label className="flex flex-col gap-0.5 text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                  Timezone
                  <select
                    value={timezone}
                    onChange={(e) => updateLocalePrefs({ timezone: e.target.value })}
                    className="min-h-[38px] rounded-xl border border-slate-200 bg-white px-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-[#121218] dark:text-white"
                  >
                    {!timezones.includes(timezone) && <option value={timezone}>{timezone}</option>}
                    {timezones.map((tz) => (
                      <option key={tz} value={tz}>
                        {tz}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </div>
          </div>
        )}

        {/* Step dots */}
        <div className="mt-6 flex items-center justify-center gap-2" aria-hidden="true">
          {STEPS.map((s, idx) => (
            <span
              key={s.title}
              className={`h-2 rounded-full transition-all ${
                idx === step
                  ? "w-7 bg-[#703ceb] dark:bg-[#8c56f2]"
                  : "w-2 bg-slate-200 dark:bg-slate-700"
              }`}
            />
          ))}
        </div>

        {/* Controls */}
        <div className="mt-7 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={finish}
            className="min-h-[44px] rounded-xl px-4 text-sm font-semibold text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white cursor-pointer"
          >
            Skip
          </button>

          <button
            type="button"
            onClick={() => (isLast ? finish() : setStep((s) => s + 1))}
            className="flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#703ceb] px-5 text-sm font-bold text-white shadow-md shadow-[#703ceb]/25 transition hover:bg-[#5f2fd0] active:scale-[0.98] cursor-pointer"
          >
            <span>{isLast ? "Get Started" : "Next"}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
