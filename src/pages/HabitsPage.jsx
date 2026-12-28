// src/pages/HabitsPage.jsx
import { useEffect, useState, useMemo, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  fetchHabitsFirestore,
  addHabitFirestore,
  updateHabitFirestore,
  deleteHabitFirestore,
  toggleHabitCompletionFirestore,
} from "../redux/habitsSlice";
import { getHabitSummary, isHabitScheduledOnDay } from "../redux/habitSelectors";
import {
  Flame,
  Plus,
  Check,
  ChevronLeft,
  ChevronRight,
  MoreVertical,
  Pause,
  Trash2,
  Edit2,
  X,
} from "lucide-react";
import { formatLocalDate, getWeekDates, formatWeekRangeString } from "../utils/dateUtils";
import { useLocale } from "../LocaleContext";
import SwipeableRow from "../components/SwipeableRow";
import EmptyState from "../components/EmptyState";
import PullToRefresh from "../components/PullToRefresh";
import { triggerHaptic } from "../utils/haptics";

const SUGGESTIONS = [
  { name: "Drink water", icon: "💧" },
  { name: "Exercise", icon: "🏃" },
  { name: "Read", icon: "📖" },
  { name: "Walk", icon: "🚶" },
  { name: "Meditate", icon: "🧘" },
  { name: "Journal", icon: "✍️" },
];

const EMOJI_OPTIONS = ["💧", "🏃", "📖", "🧘", "🌙", "🥗", "🎯", "💪", "🚲", "🍎", "🧠", "✍️", "🚶", "☕"];

const WEEK_DAYS_SHORT = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const getDayOfWeekName = (dateObj) => {
  const dayNum = dateObj.getDay();
  const map = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  return map[dayNum];
};

const safeDays = (habit) => (Array.isArray(habit?.customDays) ? habit.customDays : []);

const calculateStreak = (habit, completions = []) => {
  if (!habit?.id) return 0;
  const list = Array.isArray(completions) ? completions : [];
  const habitCompletions = list.filter((c) => c && c.habitId === habit.id && c.completed);
  const completionDates = new Set(habitCompletions.map((c) => String(c.date || "").slice(0, 10)));

  let streak = 0;
  const today = new Date();
  today.setHours(12, 0, 0, 0);

  for (let i = 0; i < 60; i++) {
    const checkDate = new Date(today);
    checkDate.setDate(checkDate.getDate() - i);
    const dateStr = formatLocalDate(checkDate);
    const dayName = getDayOfWeekName(checkDate);

    let isScheduled = true;
    if (habit.frequency === "weekdays") isScheduled = dayName !== "Sat" && dayName !== "Sun";
    else if (habit.frequency === "weekends") isScheduled = dayName === "Sat" || dayName === "Sun";
    else if (habit.frequency === "custom") isScheduled = safeDays(habit).includes(dayName);

    if (isScheduled) {
      if (completionDates.has(dateStr)) {
        streak++;
      } else {
        if (i > 0) break;
      }
    }
  }

  return streak;
};

export default function HabitsPage() {
  const dispatch = useDispatch();
  const { getToday, getWeekdayShort } = useLocale();
  const { habits = [], completions = [] } = useSelector((state) => state.habits || {});

  const [weekOffset, setWeekOffset] = useState(0);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingHabit, setEditingHabit] = useState(null);
  const [activeMenuHabitId, setActiveMenuHabitId] = useState(null);
  const [deleteTargetHabit, setDeleteTargetHabit] = useState(null);
  const [habitToast, setHabitToast] = useState(null);
  const toastTimerRef = useRef(null);

  const showHabitToast = (message, undoHabit = null) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setHabitToast({ message, undoHabit });
    toastTimerRef.current = setTimeout(() => setHabitToast(null), undoHabit ? 5000 : 3000);
  };

  useEffect(() => () => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
  }, []);

  // Form State for Simple Add/Edit Flow
  const [name, setName] = useState("");
  const [icon, setIcon] = useState("🎯");
  const [frequency, setFrequency] = useState("daily");
  const [customDays, setCustomDays] = useState(["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]);
  const [target, setTarget] = useState("");
  const [reminderTime, setReminderTime] = useState("");
  const [showMoreOptions, setShowMoreOptions] = useState(false);

  const todayStr = getToday();
  const todayDayNameGlobal = getWeekdayShort();
  const weekDates = useMemo(() => getWeekDates(weekOffset), [weekOffset]);
  const weekRangeLabel = useMemo(() => formatWeekRangeString(weekDates, weekOffset), [weekDates, weekOffset]);
  const [popKey, setPopKey] = useState(null);

  useEffect(() => {
    dispatch(fetchHabitsFirestore());
  }, [dispatch]);

  useEffect(() => {
    const onQuickAdd = () => openCreateModal();
    window.addEventListener("minddo:quick-add-habit", onQuickAdd);
    return () => window.removeEventListener("minddo:quick-add-habit", onQuickAdd);
  }, []);

  // Shared single source of truth with DashboardPage (deduplicated, excludes archived)
  const habitSummary = useMemo(
    () => getHabitSummary(habits, completions, todayStr, todayDayNameGlobal),
    [habits, completions, todayStr, todayDayNameGlobal]
  );
  const activeHabits = habitSummary.activeHabits;
  const pausedHabits = habitSummary.pausedHabits;

  // Calculate weekly cells using the exact same activeHabits & today counts as DashboardPage
  const weeklyProgress = useMemo(() => {
    let totalCells = 0;
    let completedCells = 0;

    activeHabits.forEach((habit) => {
      weekDates.forEach((d) => {
        const dateStr = formatLocalDate(d);
        const dayName = getDayOfWeekName(d);
        if (isHabitScheduledOnDay(habit, dayName)) {
          totalCells++;
          const isDone = completions.some(
            (c) => c && c.habitId === habit.id && c.date === dateStr && c.completed
          );
          if (isDone) completedCells++;
        }
      });
    });

    return {
      totalCells,
      completedCells,
      todayTotal: habitSummary.todayTotal,
      todayCompleted: habitSummary.todayCompleted,
    };
  }, [activeHabits, weekDates, completions, habitSummary]);

  const openCreateModal = () => {
    setEditingHabit(null);
    setName("");
    setIcon("🎯");
    setFrequency("daily");
    setCustomDays(["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]);
    setTarget("");
    setReminderTime("");
    setShowMoreOptions(false);
    setShowAddModal(true);
  };

  const openEditModal = (habit) => {
    if (!habit) return;
    setEditingHabit(habit);
    setName(String(habit.name || ""));
    setIcon(String(habit.icon || "🎯"));
    setFrequency(String(habit.frequency || "daily"));
    setCustomDays(Array.isArray(habit.customDays) ? habit.customDays : ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]);
    setTarget(String(habit.target ?? ""));
    setReminderTime(String(habit.reminderTime || ""));
    setShowMoreOptions(true);
    setActiveMenuHabitId(null);
    setShowAddModal(true);
  };

  const handleSaveHabit = () => {
    const cleanName = String(name || "").trim();
    if (!cleanName) return;

    const payload = {
      id: editingHabit ? editingHabit.id : undefined,
      name: cleanName,
      icon: icon || "🎯",
      frequency: frequency || "daily",
      customDays: Array.isArray(customDays) ? customDays : ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
      target: String(target ?? "").trim(),
      reminderTime: String(reminderTime || ""),
      paused: editingHabit ? Boolean(editingHabit.paused) : false,
    };

    if (editingHabit) {
      dispatch(updateHabitFirestore(payload));
    } else {
      dispatch(addHabitFirestore(payload));
    }

    setShowAddModal(false);
  };

  const handleSuggestionClick = (sugg) => {
    setName(sugg.name);
    setIcon(sugg.icon);
  };

  const toggleDayInCustom = (shortDay) => {
    setCustomDays((curr) =>
      curr.includes(shortDay) ? curr.filter((d) => d !== shortDay) : [...curr, shortDay]
    );
  };

  const toggleHabitDay = (habitId, dateStr) => {
    // Block future day completions — progress & streaks only count today and past days
    if (!dateStr || dateStr > todayStr) return;
    const alreadyDone = completions.some(
      (c) => c.habitId === habitId && c.date === dateStr && c.completed
    );
    if (!alreadyDone) {
      triggerHaptic([12, 20, 12]);
      setPopKey(`${habitId}-${dateStr}`);
      setTimeout(() => setPopKey(null), 320);
    }
    dispatch(toggleHabitCompletionFirestore(habitId, dateStr));
  };

  return (
    <div className="h-full flex flex-col max-w-7xl mx-auto w-full gap-2 sm:gap-2.5 overflow-hidden select-none">
      {/* 1. COMPACT UNIFIED TOP HEADER */}
      <div className="shrink-0 flex items-center justify-between gap-2 pb-1 border-b border-slate-200/60 dark:border-slate-800/60">
        <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
          <div className="w-7 h-7 sm:w-8 sm:h-8 bg-indigo-100 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 rounded-xl flex items-center justify-center shrink-0">
            <Flame className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-indigo-500" />
          </div>
          <div className="min-w-0">
            <h1 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white tracking-tight leading-tight truncate">
              Habits
            </h1>
            <p className="text-[10px] sm:text-xs text-slate-500 dark:text-slate-400 leading-none mt-0.5 truncate">
              Daily routines & streaks
            </p>
          </div>
        </div>

        {/* Right Actions: Week Navigator + Add Habit */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Week Selector Pill */}
          <div className="flex items-center gap-0.5 rounded-xl bg-white dark:bg-[#121214] border border-slate-200/80 dark:border-slate-800 p-0.5 shadow-2xs">
            <button
              type="button"
              onClick={() => setWeekOffset((prev) => prev - 1)}
              className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white transition cursor-pointer"
              title="Previous week"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>

            <span className="px-1 text-[11px] sm:text-xs font-bold text-slate-800 dark:text-slate-200 whitespace-nowrap">
              {weekRangeLabel}
            </span>

            <button
              type="button"
              onClick={() => setWeekOffset((prev) => prev + 1)}
              className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white transition cursor-pointer"
              title="Next week"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>

            {weekOffset !== 0 && (
              <button
                type="button"
                onClick={() => setWeekOffset(0)}
                className="px-1.5 py-0.5 text-[10px] font-bold rounded-md bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-100 transition cursor-pointer"
              >
                Today
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center justify-center gap-1 rounded-xl bg-indigo-600 px-2.5 py-1 sm:px-3 sm:py-1.5 text-xs font-bold text-white shadow-2xs transition hover:bg-indigo-500 active:scale-95 cursor-pointer shrink-0"
          >
            <Plus className="h-3.5 w-3.5 stroke-[3]" />
            <span className="hidden sm:inline">Add Habit</span>
            <span className="sm:hidden">Add</span>
          </button>
        </div>
      </div>

      {/* 2. MAIN BENTO CONTAINER */}
      <PullToRefresh
        onRefresh={() => dispatch(fetchHabitsFirestore())}
        className="bento-card !p-2.5 sm:!p-3 rounded-2xl flex-1 min-h-0 flex flex-col lg:overflow-hidden overflow-y-auto border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#14141a] shadow-2xs"
      >
        {activeHabits.length === 0 && pausedHabits.length === 0 ? (
          <EmptyState
            icon={Flame}
            title="Your routines start here"
            description="Add a simple daily habit to start building streaks and tracking your weekly consistency."
            actionLabel="Add Habit"
            onAction={openCreateModal}
            className="my-auto"
          />
        ) : (
          <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
            {/* DESKTOP MATRIX TABLE (LG and up) */}
            <div className="hidden lg:flex flex-1 min-h-0 flex-col overflow-y-auto no-scrollbar">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200/80 dark:border-slate-800 text-[11px] font-extrabold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    <th className="py-2 px-3 sticky left-0 bg-white dark:bg-[#14141a] z-10 w-64 xl:w-72 shadow-2xs">
                      Habit
                    </th>
                    {weekDates.map((d, i) => {
                      const dateStr = formatLocalDate(d);
                      const isToday = dateStr === todayStr;
                      const dayName = WEEK_DAYS_SHORT[i];
                      const dayNum = d.getDate();

                      return (
                        <th
                          key={dateStr}
                          className={`py-1.5 px-2 text-center transition-colors ${
                            isToday
                              ? "bg-indigo-50/80 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 rounded-t-xl"
                              : "text-slate-500 dark:text-slate-400"
                          }`}
                        >
                          <div className="flex flex-col items-center">
                            <span className="text-[10px] font-bold">
                              {isToday ? "TODAY" : dayName}
                            </span>
                            <span className="text-xs font-extrabold mt-0.5">{dayNum}</span>
                          </div>
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                  {activeHabits.map((habit) => {
                    const streak = calculateStreak(habit, completions);

                    return (
                      <tr key={habit.id} className="hover:bg-slate-50/60 dark:hover:bg-[#1a1a1e]/40 transition-colors">
                        {/* Habit Title Column (Sticky) */}
                        <td className="py-2 px-3 sticky left-0 bg-white dark:bg-[#14141a] z-10 w-64 xl:w-72 shadow-2xs">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="text-sm shrink-0">{habit.icon || "🎯"}</span>
                              <div className="min-w-0">
                                <span
                                  onClick={() => openEditModal(habit)}
                                  className="block text-xs sm:text-sm font-bold text-slate-900 dark:text-white whitespace-normal leading-snug cursor-pointer hover:text-[#703ceb] dark:hover:text-[#c5aefa] transition"
                                >
                                  {habit.name}
                                </span>
                                {(habit.target || habit.frequency) && (
                                  <span className="block text-[11px] font-medium text-slate-600 dark:text-slate-300 leading-tight mt-0.5">
                                    {[habit.target, habit.frequency].filter(Boolean).join(" · ")}
                                  </span>
                                )}
                              </div>
                              {streak > 0 && (
                                <span className="inline-flex items-center gap-0.5 text-[9px] font-extrabold text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-500/10 px-1.5 py-0.5 rounded-md shrink-0">
                                  🔥 {streak}d
                                </span>
                              )}
                            </div>

                            {/* Options Dropdown */}
                            <div className="relative shrink-0">
                              <button
                                type="button"
                                onClick={() =>
                                  setActiveMenuHabitId((prev) => (prev === habit.id ? null : habit.id))
                                }
                                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition cursor-pointer"
                              >
                                <MoreVertical className="w-3.5 h-3.5" />
                              </button>

                              {activeMenuHabitId === habit.id && (
                                <div className="absolute right-0 top-6 z-30 w-28 rounded-xl border border-slate-200 bg-white p-1 shadow-xl dark:border-slate-800 dark:bg-[#1a1a1e] space-y-0.5">
                                  <button
                                    type="button"
                                    onClick={() => openEditModal(habit)}
                                    className="w-full flex items-center gap-1.5 px-2 py-1 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg text-left cursor-pointer"
                                  >
                                    <Edit2 className="w-3 h-3" />
                                    Edit
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      dispatch(updateHabitFirestore({ ...habit, paused: true }));
                                      setActiveMenuHabitId(null);
                                    }}
                                    className="w-full flex items-center gap-1.5 px-2 py-1 text-xs font-semibold text-amber-600 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-500/10 rounded-lg text-left cursor-pointer"
                                  >
                                    <Pause className="w-3 h-3" />
                                    Pause
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setDeleteTargetHabit(habit);
                                      setActiveMenuHabitId(null);
                                    }}
                                    className="w-full flex items-center gap-1.5 px-2 py-1 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 rounded-lg text-left cursor-pointer"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                    Delete
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                        </td>

                        {/* 7 Checkboxes */}
                        {weekDates.map((d) => {
                          const dateStr = formatLocalDate(d);
                          const isToday = dateStr === todayStr;
                          const isFuture = dateStr > todayStr;
                          const isDone = (Array.isArray(completions) ? completions : []).some(
                            (c) => c && c.habitId === habit.id && c.date === dateStr && c.completed
                          );

                          return (
                            <td
                              key={dateStr}
                              className={`py-2 px-1 text-center align-middle transition-colors ${
                                isToday ? "bg-indigo-50/40 dark:bg-indigo-500/5" : ""
                              }`}
                            >
                              <button
                                type="button"
                                disabled={isFuture}
                                aria-disabled={isFuture}
                                title={isFuture ? "Cannot complete future days" : undefined}
                                onClick={() => {
                                  if (!isFuture) toggleHabitDay(habit.id, dateStr);
                                }}
                                className={`w-6 h-6 mx-auto rounded-lg flex items-center justify-center text-xs font-bold transition-all ${
                                  isFuture
                                    ? "border border-dashed border-slate-200 dark:border-slate-800 text-transparent opacity-40 cursor-not-allowed"
                                    : isDone
                                    ? "bg-emerald-500 text-white shadow-2xs hover:bg-emerald-600 active:scale-95 cursor-pointer"
                                    : "border border-slate-300 dark:border-slate-700 text-transparent hover:border-indigo-500 dark:hover:border-indigo-400 hover:bg-indigo-50/30 cursor-pointer"
                                }`}
                                aria-label={`${isFuture ? "Future day locked:" : "Toggle"} ${habit.name} for ${dateStr}`}
                              >
                                {isDone && !isFuture ? <Check className="w-3.5 h-3.5 stroke-[3]" /> : ""}
                              </button>
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* MOBILE HABIT CARDS VIEW (Fits 100% mobile screen width, swipe right = toggle today, left = edit/delete) */}
            <div className="block lg:hidden flex-1 min-h-0 overflow-y-auto space-y-2 pt-1 no-scrollbar">
              {activeHabits.map((habit) => {
                const streak = calculateStreak(habit, completions);
                const doneToday = completions.some(
                  (c) => c.habitId === habit.id && c.date === todayStr && c.completed
                );

                return (
                  <SwipeableRow
                    key={habit.id}
                    isCompleted={doneToday}
                    completeLabel="Today ✓"
                    onComplete={() => toggleHabitDay(habit.id, todayStr)}
                    onEdit={() => openEditModal(habit)}
                    onDelete={() => setDeleteTargetHabit(habit)}
                  >
                    <div
                      className="rounded-xl border border-slate-200/80 bg-slate-50/80 p-2.5 dark:border-slate-800/80 dark:bg-[#191922] shadow-2xs"
                    >
                    {/* Habit Title Row */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="text-sm shrink-0">{habit.icon || "🎯"}</span>
                        <div className="min-w-0">
                          <span
                            onClick={() => openEditModal(habit)}
                            className="block text-xs font-bold text-slate-900 dark:text-white truncate cursor-pointer hover:text-indigo-600"
                          >
                            {habit.name}
                          </span>
                          {(habit.target || habit.frequency) && (
                            <span className="block text-[10px] font-medium text-slate-600 dark:text-slate-300 truncate">
                              {[habit.target, habit.frequency].filter(Boolean).join(" · ")}
                            </span>
                          )}
                        </div>
                        {streak > 0 && (
                          <span className="inline-flex items-center gap-0.5 text-[9px] font-extrabold text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-500/10 px-1 py-0.5 rounded-md shrink-0">
                            🔥 {streak}d
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => openEditModal(habit)}
                          className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                          title="Edit"
                        >
                          <Edit2 className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => dispatch(updateHabitFirestore({ ...habit, paused: true }))}
                          className="p-1 rounded-lg text-slate-400 hover:text-amber-600"
                          title="Pause"
                        >
                          <Pause className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTargetHabit(habit)}
                          className="p-1 rounded-lg text-slate-400 hover:text-rose-600"
                          title="Delete"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>

                    {/* 7 Days Quick Check Buttons Row */}
                    <div className="grid grid-cols-7 gap-1 mt-2 pt-1.5 border-t border-slate-200/60 dark:border-slate-800/60">
                      {weekDates.map((d, i) => {
                        const dateStr = formatLocalDate(d);
                        const isToday = dateStr === todayStr;
                        const isFuture = dateStr > todayStr;
                        const isDone = completions.some(
                          (c) => c.habitId === habit.id && c.date === dateStr && c.completed
                        );

                        return (
                          <button
                            key={dateStr}
                            type="button"
                            disabled={isFuture}
                            aria-disabled={isFuture}
                            title={isFuture ? "Cannot complete future days" : undefined}
                            onClick={() => {
                              if (!isFuture) toggleHabitDay(habit.id, dateStr);
                            }}
                            aria-label={`${habit.name} on ${WEEK_DAYS_SHORT[i]} ${d.getDate()}${isFuture ? " locked (future day)" : isDone ? " completed" : ""}`}
                            className={`flex min-h-[44px] flex-col items-center justify-center py-1 rounded-lg text-center transition ${
                              isFuture
                                ? "bg-slate-100/60 dark:bg-[#16161d] border border-dashed border-slate-200 dark:border-slate-800 text-slate-400 dark:text-slate-600 opacity-50 cursor-not-allowed"
                                : isDone
                                ? "bg-emerald-600 text-white shadow-2xs font-bold cursor-pointer"
                                : isToday
                                ? "border-2 border-[#703ceb] bg-[#703ceb]/10 text-[#703ceb] dark:text-[#c5aefa] font-bold cursor-pointer"
                                : "bg-white dark:bg-[#1f1f2a] border border-slate-200/80 dark:border-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer"
                            } ${popKey === `${habit.id}-${dateStr}` ? "animate-check-pop" : ""}`}
                          >
                            <span className="text-[10px] leading-none font-bold">
                              {WEEK_DAYS_SHORT[i][0]}
                            </span>
                            <span className="text-[10px] mt-0.5 leading-none">
                              {isDone ? "✓" : d.getDate()}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                    </div>
                  </SwipeableRow>
                );
              })}
            </div>

            {/* Matrix Footer Progress Summary with clear scheduled-day breakdown */}
            <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-2 shrink-0 text-xs font-medium text-slate-700 dark:text-slate-200">
              <span>
                Today:{" "}
                <strong className="text-[#703ceb] dark:text-[#c5aefa]">
                  {weeklyProgress.todayCompleted} / {weeklyProgress.todayTotal} scheduled
                </strong>
                <span className="text-slate-600 dark:text-slate-300 ml-1.5">
                  · {activeHabits.length} active total
                </span>
              </span>
              <span title="Sum of scheduled days across each active habit (daily = 7, weekdays = 5, custom = selected days)">
                Scheduled this week:{" "}
                <strong className="text-slate-900 dark:text-white">
                  {weeklyProgress.completedCells} / {weeklyProgress.totalCells} (
                  {weeklyProgress.totalCells
                    ? Math.round((weeklyProgress.completedCells / weeklyProgress.totalCells) * 100)
                    : 0}
                  %)
                </strong>
                <span className="hidden sm:inline text-slate-500 dark:text-slate-400 ml-1">
                  · {activeHabits.filter((h) => h.frequency === "daily").length} daily,{" "}
                  {activeHabits.filter((h) => h.frequency === "weekdays").length} weekday,{" "}
                  {activeHabits.filter((h) => h.frequency === "custom").length} custom
                </span>
              </span>
            </div>

            {/* Paused Habits List */}
            {pausedHabits.length > 0 && (
              <div className="pt-2 border-t border-dashed border-amber-200 dark:border-amber-500/20 shrink-0">
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400 block mb-1">
                  Paused Habits ({pausedHabits.length})
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {pausedHabits.map((h) => (
                    <div
                      key={h.id}
                      className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg bg-amber-50 dark:bg-amber-500/10 border border-amber-200/80 dark:border-amber-500/20 text-xs font-semibold text-amber-800 dark:text-amber-300"
                    >
                      <span>{h.icon || "🎯"}</span>
                      <span className="truncate">{h.name}</span>
                      <button
                        type="button"
                        onClick={() => dispatch(updateHabitFirestore({ ...h, paused: false }))}
                        className="ml-0.5 text-[10px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                      >
                        Resume
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </PullToRefresh>

      {/* ULTRA-SIMPLE ADD HABIT FLOW MODAL */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 sm:p-4 backdrop-blur-xs">
          <div className="w-[calc(100vw-24px)] max-w-md rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-2xl dark:border-slate-800 dark:bg-[#121214]">
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-2.5 border-b border-slate-100 dark:border-slate-800">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {editingHabit ? "Edit Habit" : "Add New Habit"}
              </h2>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="p-1 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3.5 py-3">
              {/* STEP 1: What do you want to do regularly? */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                  Habit Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Drink more water"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs sm:text-sm font-semibold text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-800 dark:bg-[#1a1a1e] dark:text-white"
                  autoFocus
                />

                {/* Quick suggestions */}
                {!editingHabit && (
                  <div className="mt-2">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                      Quick suggestions
                    </span>
                    <div className="flex flex-wrap gap-1">
                      {SUGGESTIONS.map((sugg) => (
                        <button
                          key={sugg.name}
                          type="button"
                          onClick={() => handleSuggestionClick(sugg)}
                          className="px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-semibold hover:bg-indigo-50 hover:text-indigo-600 dark:hover:bg-indigo-500/20 transition cursor-pointer"
                        >
                          {sugg.icon} + {sugg.name}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* STEP 2: How often? */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                  Frequency
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  {[
                    { id: "daily", label: "Every day" },
                    { id: "weekdays", label: "Weekdays" },
                    { id: "weekends", label: "Weekends" },
                    { id: "custom", label: "Custom" },
                  ].map((freq) => (
                    <button
                      key={freq.id}
                      type="button"
                      onClick={() => setFrequency(freq.id)}
                      className={`py-1.5 px-2.5 rounded-xl text-xs font-bold transition cursor-pointer border ${
                        frequency === freq.id
                          ? "bg-indigo-600 text-white border-indigo-600 shadow-2xs"
                          : "bg-slate-50 text-slate-700 border-slate-200 dark:bg-[#1a1a1e] dark:text-slate-300 dark:border-slate-800 hover:bg-slate-100"
                      }`}
                    >
                      {freq.label}
                    </button>
                  ))}
                </div>

                {frequency === "custom" && (
                  <div className="mt-2 flex justify-between gap-1">
                    {WEEK_DAYS_SHORT.map((shortDay) => {
                      const isSel = customDays.includes(shortDay);
                      return (
                        <button
                          key={shortDay}
                          type="button"
                          onClick={() => toggleDayInCustom(shortDay)}
                          className={`h-7 w-7 rounded-lg text-xs font-bold transition cursor-pointer ${
                            isSel
                              ? "bg-indigo-600 text-white"
                              : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
                          }`}
                        >
                          {shortDay[0]}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* OPTIONAL MORE OPTIONS */}
              <div>
                <button
                  type="button"
                  onClick={() => setShowMoreOptions((prev) => !prev)}
                  className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                >
                  {showMoreOptions ? "– Less options" : "+ More options (optional)"}
                </button>

                {showMoreOptions && (
                  <div className="mt-2.5 space-y-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                        Icon
                      </label>
                      <div className="flex flex-wrap gap-1">
                        {EMOJI_OPTIONS.map((e) => (
                          <button
                            key={e}
                            type="button"
                            onClick={() => setIcon(e)}
                            className={`h-7 w-7 rounded-lg text-sm flex items-center justify-center transition cursor-pointer ${
                              icon === e
                                ? "bg-indigo-100 dark:bg-indigo-500/20 border-2 border-indigo-500"
                                : "bg-slate-100 dark:bg-slate-800"
                            }`}
                          >
                            {e}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                          Target (optional)
                        </label>
                        <input
                          type="text"
                          value={target}
                          onChange={(e) => setTarget(e.target.value)}
                          placeholder="e.g. 8 glasses"
                          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-900 outline-none dark:border-slate-800 dark:bg-[#1a1a1e] dark:text-white"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                          Reminder Time
                        </label>
                        <input
                          type="time"
                          value={reminderTime}
                          onChange={(e) => setReminderTime(e.target.value)}
                          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-900 outline-none dark:border-slate-800 dark:bg-[#1a1a1e] dark:text-white"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-end space-x-2 pt-2.5 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="px-3.5 py-1.5 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveHabit}
                disabled={!name.trim()}
                className="px-4 py-1.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 rounded-xl transition cursor-pointer shadow-2xs"
              >
                {editingHabit ? "Save Changes" : "Add Habit"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Habit Confirmation Modal */}
      {deleteTargetHabit && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          onClick={() => setDeleteTargetHabit(null)}
        >
          <div
            className="w-full max-w-xs rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-800 dark:bg-[#16161d]"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Delete habit?</h3>
            <p className="mt-1 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
              Remove &ldquo;{deleteTargetHabit.name}&rdquo;? You can undo right after.
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTargetHabit(null)}
                className="min-h-[44px] rounded-xl border border-slate-200 px-4 text-xs font-bold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  const snapshot = { ...deleteTargetHabit };
                  dispatch(deleteHabitFirestore(snapshot.id));
                  setDeleteTargetHabit(null);
                  showHabitToast(`Deleted "${snapshot.name}"`, snapshot);
                }}
                className="min-h-[44px] rounded-xl bg-rose-600 px-4 text-xs font-bold text-white hover:bg-rose-700 cursor-pointer"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Habit Undo / Feedback Toast */}
      {habitToast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-24 lg:bottom-6 left-1/2 -translate-x-1/2 z-40 flex items-center gap-3 rounded-2xl bg-slate-900 text-white px-4 py-2.5 text-xs font-semibold shadow-xl border border-slate-700/80 max-w-[calc(100vw-32px)]"
        >
          <span className="truncate">{habitToast.message}</span>
          {habitToast.undoHabit && (
            <button
              type="button"
              onClick={() => {
                const restore = habitToast.undoHabit;
                setHabitToast(null);
                dispatch(addHabitFirestore(restore));
                showHabitToast(`Restored "${restore.name}"`);
              }}
              className="shrink-0 rounded-lg bg-[#703ceb] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#5f2fd0] cursor-pointer"
            >
              Undo
            </button>
          )}
        </div>
      )}
    </div>
  );
}
