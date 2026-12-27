// src/demo/demoSession.js
import { supabase, isSupabaseConfigured } from "../supabase.js";
import { setTasks, fetchTasksFirestore } from "../redux/tasksSlice.js";
import { setNotes, fetchNotesFirestore } from "../redux/notesSlice.js";
import { setGrocery, fetchGroceryFirestore } from "../redux/grocerySlice.js";
import { setHabitsState, fetchHabitsFirestore } from "../redux/habitsSlice.js";
import { setMeals, fetchMealsFirestore } from "../redux/mealsSlice.js";
import { setExpenses, fetchExpensesFirestore } from "../redux/expensesSlice.js";
import { setProfile, setWeeklyGroceryBudget, fetchUserProfile } from "../redux/profileSlice.js";

export const DEMO_ACTIVE_KEY = "tm.demo.active";
export const DEMO_LOCALE_STORAGE_KEY = "tm.demo.localePrefs";

function clearLocalSamCaches() {
  try {
    if (typeof localStorage === "undefined") return;
    const keysToRemove = [
      "tm.tasks",
      "tm.habits",
      "tm.grocery",
      "tm.meals",
      "tm.expenses",
      "tm.notes",
      "tm.reminders",
      "tm.notifications",
      DEMO_LOCALE_STORAGE_KEY,
    ];
    for (const k of keysToRemove) localStorage.removeItem(k);
    Object.keys(localStorage).forEach((k) => {
      if (k.startsWith("tm.sam_messages_")) {
        localStorage.removeItem(k);
      }
    });
    if (typeof sessionStorage !== "undefined") {
      sessionStorage.removeItem("minddo.reminderToast.shownKeys");
    }
  } catch {
    // ignore storage errors
  }
}

export function getDemoCredentials() {
  const env = typeof import.meta !== "undefined" && import.meta.env ? import.meta.env : {};
  const email = (env.VITE_DEMO_EMAIL || "zara.williams@demo.mindo.app").trim();
  const password = (env.VITE_DEMO_PASSWORD || "MindoDemo!2026").trim();
  return { email, password };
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

export function isDemoUser(user) {
  if (!user) return false;
  if (isDemoMode()) return true;
  const { email } = getDemoCredentials();
  return Boolean(user.email && email && user.email.toLowerCase() === email.toLowerCase());
}

export async function loadDemoDataFromSupabase(dispatch) {
  if (!dispatch) return;
  await Promise.allSettled([
    dispatch(fetchUserProfile()),
    dispatch(fetchTasksFirestore()),
    dispatch(fetchNotesFirestore()),
    dispatch(fetchGroceryFirestore()),
    dispatch(fetchHabitsFirestore()),
    dispatch(fetchMealsFirestore()),
    dispatch(fetchExpensesFirestore()),
  ]);
}

export async function startSupabaseDemoSession(dispatch) {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error(
      "Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your .env file."
    );
  }

  const { email, password } = getDemoCredentials();
  if (!email || !password) {
    throw new Error("Demo credentials are missing. Set VITE_DEMO_EMAIL and VITE_DEMO_PASSWORD in .env.");
  }

  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error || !data?.session?.user) {
    throw new Error(
      error?.message ||
        "Unable to sign into the Supabase demo account. Ensure the demo user exists in Supabase Auth."
    );
  }

  clearLocalSamCaches();
  // Reset demo Sam chat cleanly on every fresh demo entry
  try {
    await supabase.from("sam_messages").delete().eq("user_id", data.session.user.id);
  } catch {
    // non-fatal if table or policy differs
  }
  setDemoActive(true);
  await loadDemoDataFromSupabase(dispatch);

  return data.session.user;
}

export function resetReduxStoreForExit(dispatch) {
  setDemoActive(false);
  clearLocalSamCaches();
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.removeItem(DEMO_LOCALE_STORAGE_KEY);
    }
    if (typeof sessionStorage !== "undefined") {
      sessionStorage.removeItem("minddo.reminderToast.shownKeys");
    }
  } catch {
    // ignore storage errors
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
