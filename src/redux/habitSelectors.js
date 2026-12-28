// src/redux/habitSelectors.js
// Single source of truth for habit deduplication, active filtering, and counts
// shared by DashboardPage and HabitsPage so numbers ALWAYS match.

export const safeHabitDays = (habit) =>
  Array.isArray(habit?.customDays) ? habit.customDays : ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export const isHabitScheduledOnDay = (habit, dayShort) => {
  if (!habit) return false;
  if (habit.frequency === "weekdays") return dayShort !== "Sat" && dayShort !== "Sun";
  if (habit.frequency === "weekends") return dayShort === "Sat" || dayShort === "Sun";
  if (habit.frequency === "custom") return safeHabitDays(habit).includes(dayShort);
  return true;
};

export const getUniqueHabits = (habits = []) => {
  const seenIds = new Set();
  const seenNames = new Set();
  const out = [];
  for (const h of Array.isArray(habits) ? habits : []) {
    if (!h || h.archived === true) continue;
    const nameKey = String(h.name || "").trim().toLowerCase();
    if (seenIds.has(h.id) || (nameKey && seenNames.has(nameKey))) continue;
    seenIds.add(h.id);
    if (nameKey) seenNames.add(nameKey);
    out.push(h);
  }
  return out;
};

export const getHabitSummary = (habits = [], completions = [], todayStr, todayDayShort) => {
  const uniqueHabits = getUniqueHabits(habits);
  const activeHabits = uniqueHabits.filter((h) => !h.paused);
  const pausedHabits = uniqueHabits.filter((h) => h.paused);
  const todaysHabits = activeHabits.filter((h) => isHabitScheduledOnDay(h, todayDayShort));
  const safeCompletions = Array.isArray(completions) ? completions : [];
  const todayCompleted = todaysHabits.filter((h) =>
    safeCompletions.some((c) => c && c.habitId === h.id && c.date === todayStr && c.completed)
  ).length;

  return {
    uniqueHabits,
    activeHabits,
    pausedHabits,
    todaysHabits,
    todayTotal: todaysHabits.length,
    todayCompleted,
  };
};
