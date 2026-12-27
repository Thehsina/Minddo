// src/redux/habitsSlice.js
import { createSlice } from "@reduxjs/toolkit";
import { supabase, isSupabaseConfigured, getCurrentUser, isLocalDemo } from "../supabase.js";
import { DEMO_KEYS } from "../demo/localDemoSeed.js";
import { addNotification, addReminderRecord, createReminderRecord } from "../utils/notifications.js";
import { formatLocalDate } from "../utils/dateUtils.js";

const deduplicateHabits = (list = []) => {
  const seenIds = new Set();
  const seenNames = new Set();
  const out = [];
  for (const h of list || []) {
    if (!h) continue;
    const normalized = normalizeHabit(h);
    const nameKey = normalized.name.trim().toLowerCase();
    if (seenIds.has(normalized.id) || (nameKey && seenNames.has(nameKey))) continue;
    seenIds.add(normalized.id);
    if (nameKey) seenNames.add(nameKey);
    out.push(normalized);
  }
  return out;
};

const DEFAULT_DEMO_HABITS = [];

const buildDemoCompletions = () => [];

const normalizeHabit = (h = {}) => ({
  id: h?.id || `habit-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
  name: String(h?.name ?? "Untitled Habit").trim() || "Untitled Habit",
  icon: String(h?.icon || "🎯"),
  frequency: String(h?.frequency || "daily"),
  customDays: Array.isArray(h?.customDays) ? h.customDays : ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
  target: String(h?.target ?? h?.targetValue ?? h?.goal ?? "").trim(),
  reminderTime: String(h?.reminderTime ?? ""),
  paused: Boolean(h?.paused),
  createdAt: h?.createdAt || new Date().toISOString(),
});

const normalizeCompletion = (c = {}) => ({
  id: c.id || `comp-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
  habitId: c.habitId || "",
  date: c.date ? String(c.date).trim().slice(0, 10) : formatLocalDate(new Date()),
  completed: Boolean(c.completed),
  progressValue: c.progressValue ?? 1,
});

const deduplicateCompletions = (list = []) => {
  const map = new Map();
  for (const item of list) {
    if (!item || !item.habitId || !item.date) continue;
    const cleanDate = String(item.date).trim().slice(0, 10);
    const key = `${item.habitId}__${cleanDate}`;
    // If we haven't seen it yet, or if this one is marked completed
    if (!map.has(key) || item.completed) {
      map.set(key, normalizeCompletion({ ...item, date: cleanDate }));
    }
  }
  return Array.from(map.values());
};

const habitsSlice = createSlice({
  name: "habits",
  initialState: {
    habits: [],
    completions: [],
  },
  reducers: {
    setHabitsState: (state, action) => {
      state.habits = deduplicateHabits(action.payload.habits || []).sort((a, b) => {
        const ta = new Date(a.createdAt || 0).getTime() || 0;
        const tb = new Date(b.createdAt || 0).getTime() || 0;
        if (ta !== tb) return ta - tb;
        return String(a.name || "").localeCompare(String(b.name || ""));
      });
      const validIds = new Set(state.habits.map((h) => h.id));
      state.completions = deduplicateCompletions(action.payload.completions || []).filter(
        (c) => validIds.has(c.habitId)
      );
    },
    addHabit: (state, action) => {
      const normalized = normalizeHabit(action.payload);
      const existingIdx = state.habits.findIndex(
        (h) => h.id === normalized.id || h.name.trim().toLowerCase() === normalized.name.trim().toLowerCase()
      );
      if (existingIdx === -1) {
        state.habits.push(normalized);
      } else if (action.payload?.allowDuplicate) {
        state.habits.push({
          ...normalized,
          id: `habit-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        });
      } else if (normalized.target) {
        // Update target/frequency on matching habit so Sam's extracted target is never silently dropped!
        state.habits[existingIdx] = normalizeHabit({
          ...state.habits[existingIdx],
          target: normalized.target,
          frequency: normalized.frequency || state.habits[existingIdx].frequency,
        });
      }
    },
    updateHabit: (state, action) => {
      const idx = state.habits.findIndex((h) => h.id === action.payload.id);
      if (idx !== -1) {
        state.habits[idx] = normalizeHabit({ ...state.habits[idx], ...action.payload });
      }
    },
    deleteHabit: (state, action) => {
      state.habits = state.habits.filter((h) => h.id !== action.payload);
      state.completions = state.completions.filter((c) => c.habitId !== action.payload);
    },
    toggleHabitCompletion: (state, action) => {
      const { habitId, date = formatLocalDate(new Date()), progressValue } = action.payload;
      const cleanDate = String(date).trim().slice(0, 10);
      const existingIdx = state.completions.findIndex((c) => c.habitId === habitId && c.date === cleanDate);

      if (existingIdx !== -1) {
        // Toggle completion
        if (state.completions[existingIdx].completed) {
          // Remove completion completely
          state.completions = state.completions.filter((c) => !(c.habitId === habitId && c.date === cleanDate));
        } else {
          state.completions[existingIdx].completed = true;
          if (progressValue !== undefined) {
            state.completions[existingIdx].progressValue = progressValue;
          }
        }
      } else {
        state.completions.push(
          normalizeCompletion({
            habitId,
            date: cleanDate,
            completed: true,
            progressValue: progressValue ?? 1,
          })
        );
      }
    },
    setHabitProgress: (state, action) => {
      const { habitId, date = formatLocalDate(new Date()), progressValue } = action.payload;
      const cleanDate = String(date).trim().slice(0, 10);
      const existingIdx = state.completions.findIndex((c) => c.habitId === habitId && c.date === cleanDate);

      if (existingIdx !== -1) {
        state.completions[existingIdx].progressValue = progressValue;
        state.completions[existingIdx].completed = progressValue > 0;
      } else {
        state.completions.push(
          normalizeCompletion({
            habitId,
            date: cleanDate,
            completed: progressValue > 0,
            progressValue,
          })
        );
      }
    },
  },
});

export const {
  setHabitsState,
  addHabit,
  updateHabit,
  deleteHabit,
  toggleHabitCompletion,
  setHabitProgress,
} = habitsSlice.actions;

export default habitsSlice.reducer;

// LocalStorage helpers
export const readLocalHabits = () => {
  try {
    const demo = isLocalDemo();
    const habitsKey = demo ? DEMO_KEYS.habits : "tm.habits";
    const compsKey = demo ? DEMO_KEYS.completions : "tm.habit_completions";
    const habitsRaw = localStorage.getItem(habitsKey);
    const compsRaw = localStorage.getItem(compsKey);

    if (!habitsRaw) {
      const demoHabits = DEFAULT_DEMO_HABITS.map(normalizeHabit);
      const demoComps = buildDemoCompletions().map(normalizeCompletion);
      localStorage.setItem(habitsKey, JSON.stringify(demoHabits));
      localStorage.setItem(compsKey, JSON.stringify(demoComps));
      return { habits: demoHabits, completions: demoComps };
    }

    const habits = JSON.parse(habitsRaw).map(normalizeHabit);
    const completions = compsRaw ? JSON.parse(compsRaw).map(normalizeCompletion) : [];
    return { habits, completions };
  } catch (err) {
    console.error("Error reading local habits:", err);
    return { habits: DEFAULT_DEMO_HABITS.map(normalizeHabit), completions: buildDemoCompletions() };
  }
};

export const writeLocalHabits = (habits, completions) => {
  try {
    const demo = isLocalDemo();
    localStorage.setItem(demo ? DEMO_KEYS.habits : "tm.habits", JSON.stringify(habits.map(normalizeHabit)));
    localStorage.setItem(demo ? DEMO_KEYS.completions : "tm.habit_completions", JSON.stringify(completions.map(normalizeCompletion)));
  } catch (err) {
    console.error("Error writing local habits:", err);
  }
};

// Async thunks
export const fetchHabitsFirestore = () => async (dispatch, getState) => {
  try {
    if (isLocalDemo() || !isSupabaseConfigured) {
      const local = readLocalHabits();
      dispatch(setHabitsState(local));
      return;
    }

    const user = await getCurrentUser();
    if (!user) {
      const local = readLocalHabits();
      dispatch(setHabitsState(local));
      return;
    }

    // Try fetching from Supabase in deterministic order
    const { data: habitsData, error: habitsErr } = await supabase
      .from("habits")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: true })
      .order("name", { ascending: true });

    if (habitsErr) {
      // Fallback if table doesn't exist
      const local = readLocalHabits();
      dispatch(setHabitsState(local));
      return;
    }

    const { data: compsData } = await supabase
      .from("habit_completions")
      .select("*")
      .eq("user_id", user.id);

    const habits = (habitsData || []).map((row) =>
      normalizeHabit({
        id: row.id,
        name: row.name,
        icon: row.icon,
        frequency: row.frequency,
        customDays: row.custom_days,
        target: row.target,
        reminderTime: row.reminder_time,
        paused: row.paused,
        createdAt: row.created_at,
      })
    );

    const completions = (compsData || []).map((row) =>
      normalizeCompletion({
        id: row.id,
        habitId: row.habit_id,
        date: row.date,
        completed: row.completed,
        progressValue: row.progress_value,
      })
    );

    dispatch(setHabitsState({ habits, completions }));
  } catch (err) {
    console.error("Failed to fetch habits:", err);
    const local = readLocalHabits();
    dispatch(setHabitsState(local));
  }
};

export const addHabitFirestore = (habitData) => async (dispatch, getState) => {
  const allowDuplicate = Boolean(habitData?.allowDuplicate);
  const existingBefore = (getState().habits?.habits || []).find(
    (h) =>
      h &&
      (h.id === habitData?.id ||
        String(h.name || "").trim().toLowerCase() === String(habitData?.name || "").trim().toLowerCase())
  );

  const newHabit = normalizeHabit({
    ...habitData,
    id:
      allowDuplicate && existingBefore
        ? `habit-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
        : habitData?.id,
  });

  dispatch(addHabit({ ...newHabit, allowDuplicate }));

  // Handle optional reminder integration
  if (newHabit.reminderTime) {
    const todayStr = new Date().toISOString().slice(0, 10);
    const rec = createReminderRecord({
      title: `${newHabit.icon} ${newHabit.name}`,
      date: todayStr,
      time: newHabit.reminderTime,
      notes: `Habit reminder: ${newHabit.target || "Time to complete your habit!"}`,
      repeat: newHabit.frequency === "daily" ? "Daily" : "Custom",
      relatedType: "habit",
      relatedId: newHabit.id,
      route: "/habits",
    });
    addReminderRecord(rec);
    addNotification({
      title: `Habit Reminder: ${newHabit.name}`,
      message: `Scheduled reminder at ${newHabit.reminderTime}`,
      type: "system",
      relatedItemType: "habit",
      relatedItemId: newHabit.id,
      scheduledAt: rec.scheduledAt,
      route: "/habits",
    });
  }

  const state = getState().habits;
  writeLocalHabits(state.habits, state.completions);

  if (!isLocalDemo() && isSupabaseConfigured) {
    try {
      const user = await getCurrentUser();
      if (user) {
        if (existingBefore && !allowDuplicate) {
          const { error } = await supabase
            .from("habits")
            .update({
              frequency: newHabit.frequency || existingBefore.frequency,
              target: newHabit.target || existingBefore.target || "",
            })
            .eq("id", existingBefore.id)
            .eq("user_id", user.id);
          if (error) console.error("Supabase update duplicate habit error:", error);
        } else {
          const { error } = await supabase.from("habits").insert([
            {
              id: newHabit.id,
              user_id: user.id,
              name: newHabit.name,
              icon: newHabit.icon,
              frequency: newHabit.frequency,
              custom_days: newHabit.customDays,
              target: newHabit.target,
              reminder_time: newHabit.reminderTime,
              paused: newHabit.paused,
            },
          ]);
          if (error) console.error("Supabase insert habit error:", error);
        }
      }
    } catch (err) {
      console.error("Supabase insert habit error:", err);
    }
  }
};

export const updateHabitFirestore = (habitData) => async (dispatch, getState) => {
  dispatch(updateHabit(habitData));
  const state = getState().habits;
  writeLocalHabits(state.habits, state.completions);

  if (!isLocalDemo() && isSupabaseConfigured) {
    try {
      const user = await getCurrentUser();
      if (user) {
        const { error } = await supabase
          .from("habits")
          .update({
            name: habitData.name,
            icon: habitData.icon,
            frequency: habitData.frequency,
            custom_days: habitData.customDays,
            target: habitData.target,
            reminder_time: habitData.reminderTime,
            paused: habitData.paused,
          })
          .eq("id", habitData.id)
          .eq("user_id", user.id);
        if (error) console.error("Supabase update habit error:", error);
      }
    } catch (err) {
      console.error("Supabase update habit error:", err);
    }
  }
};

export const deleteHabitFirestore = (habitId) => async (dispatch, getState) => {
  dispatch(deleteHabit(habitId));
  const state = getState().habits;
  writeLocalHabits(state.habits, state.completions);

  if (!isLocalDemo() && isSupabaseConfigured) {
    try {
      const user = await getCurrentUser();
      if (user) {
        await supabase.from("habits").delete().eq("id", habitId).eq("user_id", user.id);
        await supabase.from("habit_completions").delete().eq("habit_id", habitId).eq("user_id", user.id);
      }
    } catch (err) {
      console.error("Supabase delete habit error:", err);
    }
  }
};

export const toggleHabitCompletionFirestore = (habitId, date, progressValue) => async (dispatch, getState) => {
  const cleanDate = date ? String(date).trim().slice(0, 10) : formatLocalDate(new Date());
  dispatch(toggleHabitCompletion({ habitId, date: cleanDate, progressValue }));
  const state = getState().habits;
  writeLocalHabits(state.habits, state.completions);

  if (!isLocalDemo() && isSupabaseConfigured) {
    try {
      const user = await getCurrentUser();
      if (user) {
        const comp = state.completions.find((c) => c.habitId === habitId && c.date === cleanDate);
        if (comp && comp.completed) {
          await supabase.from("habit_completions").upsert([
            {
              id: comp.id,
              user_id: user.id,
              habit_id: habitId,
              date: cleanDate,
              completed: true,
              progress_value: comp.progressValue,
            },
          ]);
        } else {
          await supabase
            .from("habit_completions")
            .delete()
            .eq("habit_id", habitId)
            .eq("date", cleanDate)
            .eq("user_id", user.id);
        }
      }
    } catch (err) {
      console.error("Supabase toggle completion error:", err);
    }
  }
};
