import { useSelector, useDispatch } from "react-redux";
import { useEffect, useState, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import { fetchTasksFirestore, toggleTaskFirestore } from "../redux/tasksSlice";
import { fetchGroceryFirestore } from "../redux/grocerySlice";
import { fetchHabitsFirestore, toggleHabitCompletionFirestore } from "../redux/habitsSlice";
import { fetchMealsFirestore } from "../redux/mealsSlice";
import {
  CheckCircle2,
  Circle,
  AlertCircle,
  ListTodo,
  ArrowRight,
  Flame,
  Sparkles,
  Clock,
  Plus,
  CalendarCheck2,
} from "lucide-react";
import { isSupabaseConfigured, getCurrentUser } from "../supabase";
import { formatLocalDate, parseTaskDate, isSameCalendarDate } from "../utils/dateUtils";
import WeeklyResetDashboard from "../components/WeeklyResetDashboard";
import { useAuth } from "../AuthContext";
import { DashboardSkeleton } from "../components/Skeleton";
import EmptyState from "../components/EmptyState";
import PullToRefresh from "../components/PullToRefresh";
import { triggerHaptic } from "../utils/haptics";

export default function DashboardPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user: authUser } = useAuth();
  const tasks = useSelector((state) => state.tasks || []);
  const { habits = [], completions = [] } = useSelector((state) => state.habits || {});

  const [user, setUser] = useState(null);
  const [showWeeklyReset, setShowWeeklyReset] = useState(false);
  const [isInitialLoading, setIsInitialLoading] = useState(tasks.length === 0 && habits.length === 0);
  const [popId, setPopId] = useState(null);

  const loadAllData = useCallback(async () => {
    await Promise.allSettled([
      dispatch(fetchTasksFirestore()),
      dispatch(fetchGroceryFirestore()),
      dispatch(fetchHabitsFirestore()),
      dispatch(fetchMealsFirestore()),
    ]);
  }, [dispatch]);

  useEffect(() => {
    let active = true;

    const init = async () => {
      try {
        if (!isSupabaseConfigured) {
          const local = localStorage.getItem("tm.local_user");
          if (active) {
            setUser(
              local
                ? JSON.parse(local)
                : { id: "local-user", email: "local@example.com", user_metadata: { display_name: "Local User" } }
            );
          }
        } else {
          const currentUser = await getCurrentUser();
          if (active) setUser(currentUser);
        }
        await loadAllData();
      } finally {
        if (active) setIsInitialLoading(false);
      }
    };

    init();
    return () => {
      active = false;
    };
  }, [loadAllData]);

  const activeUser = authUser || user;
  const displayName =
    activeUser?.user_metadata?.display_name ||
    activeUser?.user_metadata?.full_name ||
    activeUser?.email?.split("@")[0] ||
    "User";
  const todayLabel = new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date());
  const todayStr = formatLocalDate(new Date());

  // Deduplicate active habits cleanly
  const activeHabitsList = (habits || []).filter((h) => h && h.archived !== true && !h.paused);
  const todayDayShort = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][new Date().getDay()];
  const todaysHabits = activeHabitsList.filter((h) => {
    if (h.frequency === "weekdays") return todayDayShort !== "Sat" && todayDayShort !== "Sun";
    if (h.frequency === "weekends") return todayDayShort === "Sat" || todayDayShort === "Sun";
    if (h.frequency === "custom") return Array.isArray(h.customDays) ? h.customDays.includes(todayDayShort) : true;
    return true;
  });

  const isTaskOverdue = (task) => {
    if (!task || task.completed || !task.dueDate) return false;
    const parsed = parseTaskDate(task.dueDate, task.hasTime ?? task.timeEnabled);
    if (!parsed.dateEnabled || !parsed.dateStr) return false;

    const now = new Date();
    const currentTodayStr = formatLocalDate(now);

    if (parsed.dateStr < currentTodayStr) return true;
    if (parsed.dateStr === currentTodayStr && parsed.timeEnabled && parsed.timeStr) {
      const currentHours = String(now.getHours()).padStart(2, "0");
      const currentMinutes = String(now.getMinutes()).padStart(2, "0");
      return parsed.timeStr < `${currentHours}:${currentMinutes}`;
    }
    return false;
  };

  // Real accurate counts strictly matching TasksPage state.tasks
  const total = tasks.length;
  const completed = tasks.filter((t) => t.completed).length;
  const active = tasks.filter((t) => !t.completed).length;

  // Today's Tasks = strictly tasks due today (including completed today, shown with done style)
  const todayTasks = tasks
    .filter((t) => t.dueDate && isSameCalendarDate(t.dueDate, todayStr))
    .sort((a, b) => Number(Boolean(a.completed)) - Number(Boolean(b.completed)));

  // Priority Tasks = active High-priority tasks NOT already in Today's Tasks (zero duplication!)
  const todayIds = new Set(todayTasks.map((t) => t.id));
  const highPriorityActive = tasks
    .filter((t) => !t.completed && (t.priority || "").toLowerCase() === "high" && !todayIds.has(t.id))
    .sort((a, b) => new Date(a.dueDate || 0) - new Date(b.dueDate || 0));

  // Total High KPI counts ALL active high-priority tasks (matching Tasks page High filter!)
  const highPriority = tasks.filter(
    (t) => !t.completed && (t.priority || "").toLowerCase() === "high"
  ).length;
  const overdueTasks = tasks.filter(isTaskOverdue);
  const overdue = overdueTasks.length;

  const handleToggleTask = (task) => {
    if (!task.completed) {
      triggerHaptic([12, 20, 12]);
      setPopId(task.id);
      setTimeout(() => setPopId(null), 320);
    }
    dispatch(toggleTaskFirestore(task));
  };

  const handleToggleHabit = (habitId, isDone) => {
    if (!isDone) {
      triggerHaptic([12, 20, 12]);
      setPopId(habitId);
      setTimeout(() => setPopId(null), 320);
    }
    dispatch(toggleHabitCompletionFirestore(habitId, todayStr));
  };

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning";
    if (hour < 18) return "Good afternoon";
    return "Good evening";
  };

  const getPriorityBadgeClass = (priority) => {
    const p = (priority || "").toLowerCase();
    if (p === "high") return "bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-300";
    if (p === "medium") return "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300";
    if (p === "low") return "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300";
    return "bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300";
  };

  if (isInitialLoading) {
    return <DashboardSkeleton />;
  }

  return (
    <PullToRefresh
      onRefresh={loadAllData}
      className="animate-fade-in-up w-full flex flex-col gap-3 sm:gap-4 pb-6"
    >
      {/* Top Header Row */}
      <div className="shrink-0 flex items-center justify-between gap-2 w-full">
        <div className="min-w-0">
          <h1 className="text-lg sm:text-2xl md:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight leading-tight truncate">
            {getGreeting()}, {displayName.split(" ")[0]}
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 font-medium truncate">
            Here&apos;s your productivity overview for today.
          </p>
        </div>
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowWeeklyReset(true)}
            title="Weekly Reset Review"
            aria-label="Weekly Reset Review"
            className="flex h-10 sm:h-9 items-center gap-1.5 rounded-full border border-[#703ceb]/40 bg-[#703ceb]/10 hover:bg-[#703ceb]/20 px-2.5 sm:px-3 text-[#703ceb] dark:text-[#d0bdfb] transition shadow-xs cursor-pointer active:scale-95 shrink-0"
          >
            <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline text-xs font-bold whitespace-nowrap">Weekly Reset</span>
          </button>
          <div className="hidden sm:flex items-center gap-1.5 rounded-full border border-slate-200 dark:border-slate-700 bg-white/95 dark:bg-[#16161d] px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 shadow-xs shrink-0 whitespace-nowrap">
            <span className="h-2 w-2 rounded-full bg-emerald-500 shrink-0" aria-hidden="true" />
            <span>{todayLabel}</span>
          </div>
        </div>
      </div>

      {/* Bento Stats Row: Accurate clickable KPI cards */}
      <div className="grid grid-cols-5 gap-1.5 sm:gap-2.5 md:gap-3 shrink-0">
        {[
          { label: "Total", value: total, icon: ListTodo, primary: true, filter: "all" },
          { label: "Done", value: completed, icon: CheckCircle2, iconCls: "bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300", filter: "completed" },
          { label: "Active", value: active, icon: Circle, iconCls: "bg-indigo-100 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300", filter: "active" },
          { label: "High", value: highPriority, icon: AlertCircle, iconCls: "bg-rose-100 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300", filter: "high" },
          { label: "Overdue", value: overdue, icon: Clock, iconCls: "bg-orange-100 dark:bg-orange-500/20 text-orange-700 dark:text-orange-300", filter: "overdue" },
        ].map((stat) => {
          const StatIcon = stat.icon;
          return (
            <button
              key={stat.label}
              type="button"
              onClick={() => navigate("/tasks", { state: { presetFilter: stat.filter } })}
              aria-label={`${stat.label}: ${stat.value} tasks`}
              className={`bento-card !p-2 sm:!p-3 flex flex-col justify-between rounded-xl sm:rounded-2xl min-w-0 text-left transition active:scale-95 cursor-pointer ${
                stat.primary
                  ? "!bg-[#703ceb] dark:!bg-[#703ceb] border-transparent text-white"
                  : ""
              }`}
            >
              <div className="flex items-center justify-between gap-1 mb-1">
                <span
                  className={`text-[10px] sm:text-xs font-bold uppercase tracking-tight truncate ${
                    stat.primary ? "text-indigo-100" : "text-slate-600 dark:text-slate-300"
                  }`}
                >
                  {stat.label}
                </span>
                <div
                  className={`hidden sm:flex h-6 w-6 items-center justify-center rounded-lg shrink-0 ${
                    stat.primary ? "bg-white/20 text-white" : stat.iconCls
                  }`}
                >
                  <StatIcon className="w-3.5 h-3.5" aria-hidden="true" />
                </div>
              </div>
              <span
                className={`text-base sm:text-xl md:text-2xl font-black leading-none ${
                  stat.primary ? "text-white" : "text-slate-900 dark:text-white"
                }`}
              >
                {stat.value}
              </span>
            </button>
          );
        })}
      </div>

      {/* Main Tasks Grid: Natural card heights (no wasted blank space below rows) */}
      <div className="grid grid-cols-1 md:grid-cols-2 items-start gap-3 sm:gap-4">
        {/* Today's Tasks Column */}
        <div className="bento-card !p-3 sm:!p-4 flex flex-col">
          <div className="flex items-center justify-between mb-2.5 shrink-0">
            <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" aria-hidden="true" />
              Today&apos;s Tasks
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                ({todayTasks.filter((t) => !t.completed).length} left · {todayTasks.length} total)
              </span>
            </h2>
            <Link
              to="/tasks"
              className="text-xs font-bold text-[#703ceb] dark:text-[#c5aefa] flex items-center gap-1 hover:underline min-h-[36px] px-1 shrink-0"
            >
              View all <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div className="space-y-1.5 max-h-[340px] overflow-y-auto pr-0.5">
            {todayTasks.length === 0 ? (
              active > 0 || overdue > 0 ? (
                <EmptyState
                  icon={CalendarCheck2}
                  title={`You have ${active} active task${active === 1 ? "" : "s"}`}
                  description={
                    overdue > 0
                      ? `${overdue} overdue task${overdue === 1 ? "" : "s"} need attention. Nothing is due today.`
                      : "Nothing is strictly due today, but you have upcoming active tasks."
                  }
                  actionLabel="View active tasks"
                  onAction={() => navigate("/tasks", { state: { presetFilter: overdue > 0 ? "overdue" : "active" } })}
                  className="py-5"
                />
              ) : (
                <EmptyState
                  icon={CheckCircle2}
                  title="All caught up for today!"
                  description="You have no active or overdue tasks right now."
                  actionLabel="Add a task"
                  onAction={() => navigate("/tasks", { state: { openQuickAdd: true } })}
                  className="py-5"
                />
              )
            ) : (
              todayTasks.map((task) => {
                const taskOverdue = isTaskOverdue(task);
                return (
                  <div
                    key={task.id}
                    className={`flex items-center justify-between rounded-xl border p-2.5 min-h-[48px] transition-all ${
                      task.completed
                        ? "border-slate-200/70 bg-slate-50/50 dark:border-slate-800/60 dark:bg-[#17171f]/60"
                        : taskOverdue
                        ? "border-orange-300/80 bg-orange-50/70 dark:border-orange-500/30 dark:bg-orange-950/20"
                        : "border-slate-200/80 dark:border-slate-800/80 bg-slate-50/80 dark:bg-[#1a1a22]"
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() => handleToggleTask(task)}
                        className={`flex h-9 w-9 -ml-1.5 shrink-0 items-center justify-center rounded-full transition cursor-pointer ${
                          popId === task.id ? "animate-check-pop" : ""
                        }`}
                        aria-label={task.completed ? `Mark ${task.title} incomplete` : `Mark ${task.title} complete`}
                      >
                        {task.completed ? (
                          <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                        ) : (
                          <Circle className="h-5 w-5 text-slate-400 hover:text-[#703ceb]" />
                        )}
                      </button>
                      <div className="min-w-0 flex-1">
                        <span
                          className={`block text-xs sm:text-sm font-semibold truncate ${
                            task.completed
                              ? "text-slate-500 line-through dark:text-slate-400"
                              : "text-slate-900 dark:text-white"
                          }`}
                        >
                          {task.title}
                        </span>
                        {!task.completed && taskOverdue && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-orange-700 dark:text-orange-300">
                            <Clock className="h-3 w-3" aria-hidden="true" />
                            Overdue
                          </span>
                        )}
                      </div>
                    </div>
                    <span
                      className={`text-[10px] sm:text-xs font-bold px-2 py-0.5 rounded-lg shrink-0 ml-2 ${
                        task.completed
                          ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300"
                          : getPriorityBadgeClass(task.priority)
                      }`}
                    >
                      {task.completed ? "Done" : task.priority || "Normal"}
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Priority Tasks Column (High priority NOT due today — zero duplication!) */}
        <div className="bento-card !p-3 sm:!p-4 flex flex-col">
          <div className="flex items-center justify-between mb-2.5 shrink-0">
            <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
              <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" aria-hidden="true" />
              Other High Priority
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                ({highPriorityActive.length})
              </span>
            </h2>
            <Link
              to="/tasks"
              className="text-xs font-bold text-[#703ceb] dark:text-[#c5aefa] flex items-center gap-1 hover:underline min-h-[36px] px-1 shrink-0"
            >
              View all <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div className="space-y-1.5 max-h-[340px] overflow-y-auto pr-0.5">
            {highPriorityActive.length === 0 ? (
              <EmptyState
                icon={AlertCircle}
                title="No high priority tasks"
                description="Everything urgent is clear for now."
                actionLabel="Add task"
                onAction={() => navigate("/tasks", { state: { openQuickAdd: true } })}
                className="py-5"
              />
            ) : (
              highPriorityActive.map((task) => (
                <div
                  key={task.id}
                  className="flex items-center justify-between rounded-xl border border-slate-200/80 dark:border-slate-800/80 bg-slate-50/80 dark:bg-[#1a1a22] p-2.5 min-h-[48px] transition-all"
                >
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <button
                      type="button"
                      onClick={() => handleToggleTask(task)}
                      className={`flex h-9 w-9 -ml-1.5 shrink-0 items-center justify-center rounded-full transition cursor-pointer ${
                        popId === task.id ? "animate-check-pop" : ""
                      }`}
                      aria-label={`Mark ${task.title} complete`}
                    >
                      <Circle className="h-5 w-5 text-slate-400 hover:text-rose-500" />
                    </button>
                    <span className="text-xs sm:text-sm font-semibold truncate text-slate-900 dark:text-white">
                      {task.title}
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[10px] sm:text-xs font-bold px-2 py-0.5 rounded-lg bg-rose-100 dark:bg-rose-500/20 text-rose-800 dark:text-rose-300 shrink-0 ml-2">
                    <AlertCircle className="h-3 w-3" aria-hidden="true" />
                    High
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Today's Habits Overview */}
      <div className="bento-card !p-3 shrink-0 flex flex-col rounded-2xl">
        <div className="flex items-center justify-between mb-2 shrink-0">
          <span className="text-xs font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
            <Flame className="w-4 h-4 text-amber-500" aria-hidden="true" />
            Today&apos;s Habits ({todaysHabits.filter((h) => (completions || []).some((c) => c.habitId === h.id && c.date === todayStr && c.completed)).length}/{todaysHabits.length})
          </span>
          <Link
            to="/habits"
            className="text-xs font-bold text-[#703ceb] dark:text-[#c5aefa] hover:underline flex items-center gap-1 min-h-[32px] px-1"
          >
            View all <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2 text-xs">
          {todaysHabits.length === 0 ? (
            <div className="col-span-2 sm:col-span-3 lg:col-span-4 flex items-center justify-between rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-[#1a1a22] p-3">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                No habits scheduled today. Build a daily streak!
              </span>
              <Link
                to="/habits"
                className="inline-flex items-center gap-1 rounded-lg bg-[#703ceb] px-3 py-1.5 text-xs font-bold text-white"
              >
                <Plus className="h-3.5 w-3.5" /> Add
              </Link>
            </div>
          ) : (
            todaysHabits.map((h) => {
              const isDone = (completions || []).some(
                (c) => c.habitId === h.id && c.date === todayStr && c.completed
              );
              return (
                <button
                  key={h.id}
                  type="button"
                  onClick={() => handleToggleHabit(h.id, isDone)}
                  aria-pressed={isDone}
                  aria-label={`${h.name}: ${isDone ? "completed" : "not completed"}`}
                  className={`flex min-h-[44px] items-center gap-2 cursor-pointer p-2 rounded-xl border transition min-w-0 text-left active:scale-95 ${
                    isDone
                      ? "border-emerald-300/80 bg-emerald-50/80 dark:border-emerald-500/30 dark:bg-emerald-500/15"
                      : "border-slate-200/80 dark:border-slate-800/80 bg-slate-50/80 dark:bg-[#1a1a22] hover:bg-slate-100 dark:hover:bg-[#22222d]"
                  } ${popId === h.id ? "animate-check-pop" : ""}`}
                >
                  <span
                    className={`text-sm font-bold shrink-0 ${
                      isDone ? "text-emerald-600 dark:text-emerald-400" : "text-slate-400"
                    }`}
                    aria-hidden="true"
                  >
                    {isDone ? "✓" : "○"}
                  </span>
                  <span
                    className={`truncate text-xs font-semibold ${
                      isDone ? "line-through text-slate-500 dark:text-slate-400" : "text-slate-900 dark:text-white"
                    }`}
                  >
                    {h.name}
                  </span>
                </button>
              );
            })
          )}
        </div>
      </div>

      {showWeeklyReset && <WeeklyResetDashboard onClose={() => setShowWeeklyReset(false)} />}
    </PullToRefresh>
  );
}
