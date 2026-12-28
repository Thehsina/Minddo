// src/demo/demoSession.js
// 100% LOCAL-ONLY per-browser/session Demo Mode.
// ZERO Supabase reads or writes for demo users — each visitor gets an isolated,
// deterministic sandbox generated relative to today and reset cleanly on every fresh Explore Demo.

import { setTasks } from "../redux/tasksSlice.js";
import { setNotes } from "../redux/notesSlice.js";
import { setGrocery } from "../redux/grocerySlice.js";
import { setHabitsState } from "../redux/habitsSlice.js";
import { setMeals } from "../redux/mealsSlice.js";
import { setExpenses } from "../redux/expensesSlice.js";
import { setProfile, setWeeklyGroceryBudget } from "../redux/profileSlice.js";
import {
  DEMO_LOCAL_USER,
  buildLocalDemoSeed,
  writeLocalDemoSeed,
  readLocalDemoSlice,
  clearAllLocalDemoData,
} from "./localDemoSeed.js";

export const DEMO_ACTIVE_KEY = "tm.demo.active";
export const DEMO_LOCALE_STORAGE_KEY = "tm.demo.localePrefs";
export const DEMO_VERSION_KEY = "tm.demo.seedVersion";
export const DEMO_SEED_VERSION = "local-v2026-12-27";

export function getDemoCredentials() {
  return { email: DEMO_LOCAL_USER.email, password: "" };
}

export function isDemoMode() {
  try {
    return typeof localStorage !== "undefined" && localStorage.getItem(DEMO_ACTIVE_KEY) === "true";
  } catch {
    return false;
  }
}

export function setDemoActive(active) {
  try {
    if (typeof localStorage === "undefined") return;
    if (active) {
      localStorage.setItem(DEMO_ACTIVE_KEY, "true");
    } else {
      localStorage.removeItem(DEMO_ACTIVE_KEY);
    }
  } catch (err) {
    console.error("Failed to update demo session flag:", err);
  }
}

export const LEGACY_DEMO_EMAIL = "zara.williams@demo.mindo.app";

export function clearLegacySupabaseAuthTokens() {
  const purge = (store) => {
    try {
      if (!store || typeof store.length !== "number" || typeof store.key !== "function") return;
      const toRemove = [];
      for (let i = 0; i < store.length; i += 1) {
        const k = store.key(i);
        if (k && (k === "supabase.auth.token" || k === "sb:auth.token" || /^sb-.*-auth-token$/i.test(k))) {
          toRemove.push(k);
        }
      }
      toRemove.forEach((k) => store.removeItem(k));
    } catch {
      // ignore storage errors
    }
  };
  if (typeof localStorage !== "undefined") purge(localStorage);
  if (typeof sessionStorage !== "undefined") purge(sessionStorage);
}

export function isDemoUser(user) {
  if (!user) return false;
  if (user.isLocalDemo) return true;
  if (isDemoMode()) return true;
  const email = String(user.email || "").trim().toLowerCase();
  return email === DEMO_LOCAL_USER.email.toLowerCase() || email === LEGACY_DEMO_EMAIL;
}

function hydrateReduxFromSeed(dispatch, seed) {
  if (!dispatch || !seed) return;
  dispatch(setTasks(seed.tasks || []));
  dispatch(setHabitsState({ habits: seed.habits || [], completions: seed.completions || [] }));
  dispatch(setGrocery(seed.grocery || []));
  dispatch(setMeals(seed.meals || []));
  dispatch(setExpenses(seed.expenses || []));
  dispatch(setNotes(seed.notes || []));
  dispatch(setProfile(seed.profile || { full_name: "Zara Williams", email: DEMO_LOCAL_USER.email, avatar_url: "" }));
  dispatch(setWeeklyGroceryBudget(seed.profile?.weekly_grocery_budget || 200));
}

/**
 * Loads existing local demo session data into Redux (used on browser refresh while demo is active).
 * Automatically resets cleanly if seed version changed or demo data is missing.
 */
export async function loadDemoDataFromSupabase(dispatch) {
  if (typeof localStorage === "undefined") return;
  const savedVersion = localStorage.getItem(DEMO_VERSION_KEY);
  const existingTasks = readLocalDemoSlice("tasks", null);

  if (savedVersion !== DEMO_SEED_VERSION || !Array.isArray(existingTasks)) {
    const freshSeed = buildLocalDemoSeed(new Date());
    clearAllLocalDemoData();
    writeLocalDemoSeed(freshSeed);
    localStorage.setItem(DEMO_VERSION_KEY, DEMO_SEED_VERSION);
    hydrateReduxFromSeed(dispatch, freshSeed);
    return;
  }

  hydrateReduxFromSeed(dispatch, {
    tasks: existingTasks,
    habits: readLocalDemoSlice("habits", []),
    completions: readLocalDemoSlice("completions", []),
    grocery: readLocalDemoSlice("grocery", []),
    meals: readLocalDemoSlice("meals", []),
    expenses: readLocalDemoSlice("expenses", []),
    notes: readLocalDemoSlice("notes", []),
    profile: readLocalDemoSlice("profile", {
      full_name: "Zara Williams",
      email: DEMO_LOCAL_USER.email,
      weekly_grocery_budget: 200,
    }),
  });
}

/**
 * Starts a brand-new, clean, isolated LOCAL-ONLY demo session.
 * Never connects to or reads/writes Supabase shared demo rows.
 */
export async function startSupabaseDemoSession(dispatch) {
  clearLegacySupabaseAuthTokens();
  clearAllLocalDemoData();
  try {
    if (typeof sessionStorage !== "undefined") {
      sessionStorage.removeItem("minddo.reminderToast.shownKeys");
    }
  } catch {
    // ignore
  }

  const freshSeed = buildLocalDemoSeed(new Date());
  writeLocalDemoSeed(freshSeed);
  setDemoActive(true);
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(DEMO_VERSION_KEY, DEMO_SEED_VERSION);
    }
  } catch {
    // ignore
  }

  hydrateReduxFromSeed(dispatch, freshSeed);
  return { ...DEMO_LOCAL_USER };
}

export function resetReduxStoreForExit(dispatch) {
  setDemoActive(false);
  clearAllLocalDemoData();
  clearLegacySupabaseAuthTokens();
  try {
    if (typeof sessionStorage !== "undefined") {
      sessionStorage.removeItem("minddo.reminderToast.shownKeys");
    }
  } catch {
    // ignore
  }
  if (!dispatch) return;
  dispatch(setTasks([]));
  dispatch(setNotes([]));
  dispatch(setGrocery([]));
  dispatch(setHabitsState({ habits: [], completions: [] }));
  dispatch(setMeals([]));
  dispatch(setExpenses([]));
  dispatch(setProfile({ full_name: "", email: "", avatar_url: "" }));
  let savedBudget = 120;
  try {
    const raw = typeof localStorage !== "undefined" ? localStorage.getItem("tm.weekly_grocery_budget") : null;
    if (raw) savedBudget = Number(raw) || 120;
  } catch {
    savedBudget = 120;
  }
  dispatch(setWeeklyGroceryBudget(savedBudget));
}
