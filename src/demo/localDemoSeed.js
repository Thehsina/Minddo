// src/demo/localDemoSeed.js
// Deterministic, 100% local-only demo seed data generated relative to TODAY.
// Stored strictly under minddo.demo.* localStorage keys — ZERO Supabase reads/writes.

const DEMO_NS = "minddo.demo.";

export const DEMO_KEYS = {
  tasks: `${DEMO_NS}tasks`,
  habits: `${DEMO_NS}habits`,
  completions: `${DEMO_NS}completions`,
  grocery: `${DEMO_NS}grocery`,
  meals: `${DEMO_NS}meals`,
  expenses: `${DEMO_NS}expenses`,
  notes: `${DEMO_NS}notes`,
  profile: `${DEMO_NS}profile`,
  samMessages: `${DEMO_NS}sam_messages`,
  subtasks: `${DEMO_NS}subtasks`,
  reminders: `${DEMO_NS}reminders`,
  firedNotifications: `${DEMO_NS}notifications.fired`,
  localePrefs: "tm.demo.localePrefs",
};

export const DEMO_LOCAL_USER = {
  id: "demo-local-user",
  email: "demo@minddo.local",
  isLocalDemo: true,
  user_metadata: {
    display_name: "Zara",
    full_name: "Zara Williams",
  },
};

function offsetDateStr(baseDate, deltaDays) {
  const d = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate() + deltaDays, 12, 0, 0);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function buildLocalDemoSeed(referenceDate = new Date()) {
  const today = offsetDateStr(referenceDate, 0);
  const tomorrow = offsetDateStr(referenceDate, 1);
  const in3Days = offsetDateStr(referenceDate, 3);
  const yesterday = offsetDateStr(referenceDate, -1);
  const twoDaysAgo = offsetDateStr(referenceDate, -2);
  const threeDaysAgo = offsetDateStr(referenceDate, -3);
  const monthStart = `${today.slice(0, 7)}-01`;
  const nowMs = referenceDate.getTime();

  const weekdayName = (offset) => {
    const d = new Date(referenceDate.getFullYear(), referenceDate.getMonth(), referenceDate.getDate() + offset, 12, 0, 0);
    return ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][d.getDay()];
  };

  const tasks = [
    {
      id: "demo-task-1",
      title: "Review weekly goals",
      note: "Prepare top 3 priorities for the week.",
      dueDate: today,
      priority: "High",
      category: "Work",
      repeat: "Weekly",
      completed: false,
      status: "todo",
      createdAt: new Date(nowMs - 2 * 86400000).toISOString(),
    },
    {
      id: "demo-task-2",
      title: "Pick up fresh vegetables & milk",
      note: "Check pantry before heading out.",
      dueDate: today,
      priority: "Medium",
      category: "Shopping",
      repeat: "Never",
      completed: false,
      status: "todo",
      createdAt: new Date(nowMs - 86400000).toISOString(),
    },
    {
      id: "demo-task-3",
      title: "Morning stretch routine",
      note: "15 minutes mobility work.",
      dueDate: today,
      priority: "Low",
      category: "Health",
      repeat: "Daily",
      completed: true,
      status: "completed",
      createdAt: new Date(nowMs - 3 * 86400000).toISOString(),
    },
    {
      id: "demo-task-4",
      title: "Send client update email",
      note: "Share milestone summary and timeline.",
      dueDate: tomorrow,
      priority: "High",
      category: "Work",
      repeat: "Never",
      completed: false,
      status: "todo",
      createdAt: new Date(nowMs - 86400000).toISOString(),
    },
    {
      id: "demo-task-5",
      title: "Book dentist checkup",
      note: "Prefer morning slot.",
      dueDate: in3Days,
      priority: "Medium",
      category: "Health",
      repeat: "Never",
      completed: false,
      status: "todo",
      createdAt: new Date(nowMs - 2 * 86400000).toISOString(),
    },
    {
      id: "demo-task-6",
      title: "Pay electricity bill",
      note: "Check monthly statement.",
      dueDate: yesterday,
      priority: "High",
      category: "Finance",
      repeat: "Monthly",
      completed: false,
      status: "todo",
      createdAt: new Date(nowMs - 4 * 86400000).toISOString(),
    },
  ];

  const habits = [
    { id: "demo-habit-water", name: "Drink 2L Water", icon: "💧", frequency: "daily", customDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"], target: "2L", reminderTime: "", paused: false, createdAt: new Date(nowMs - 10 * 86400000).toISOString() },
    { id: "demo-habit-walk", name: "Morning Walk", icon: "🚶", frequency: "daily", customDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"], target: "30 min", reminderTime: "", paused: false, createdAt: new Date(nowMs - 9 * 86400000).toISOString() },
    { id: "demo-habit-read", name: "Read 20 Pages", icon: "📖", frequency: "daily", customDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"], target: "20 pages", reminderTime: "", paused: false, createdAt: new Date(nowMs - 8 * 86400000).toISOString() },
    { id: "demo-habit-gym", name: "Strength Workout", icon: "💪", frequency: "weekdays", customDays: ["Mon", "Tue", "Wed", "Thu", "Fri"], target: "45 min", reminderTime: "", paused: false, createdAt: new Date(nowMs - 7 * 86400000).toISOString() },
    { id: "demo-habit-stretch", name: "Stretch & Mobility", icon: "🧘", frequency: "daily", customDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"], target: "15 min", reminderTime: "", paused: false, createdAt: new Date(nowMs - 6 * 86400000).toISOString() },
    { id: "demo-habit-screen", name: "No Screens After 10 PM", icon: "🌙", frequency: "daily", customDays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"], target: "10 PM", reminderTime: "", paused: false, createdAt: new Date(nowMs - 5 * 86400000).toISOString() },
  ];

  const completions = [
    { id: "dc-1", habitId: "demo-habit-water", date: today, completed: true, progressValue: 1 },
    { id: "dc-2", habitId: "demo-habit-walk", date: today, completed: true, progressValue: 1 },
    { id: "dc-3", habitId: "demo-habit-water", date: yesterday, completed: true, progressValue: 1 },
    { id: "dc-4", habitId: "demo-habit-read", date: yesterday, completed: true, progressValue: 1 },
    { id: "dc-5", habitId: "demo-habit-stretch", date: yesterday, completed: true, progressValue: 1 },
    { id: "dc-6", habitId: "demo-habit-water", date: twoDaysAgo, completed: true, progressValue: 1 },
    { id: "dc-7", habitId: "demo-habit-walk", date: twoDaysAgo, completed: true, progressValue: 1 },
  ];

  const grocery = [
    { id: "demo-groc-1", name: "Fresh Spinach", quantity: "1 bunch", listType: "weekly", bucketLabel: "Produce", completed: false },
    { id: "demo-groc-2", name: "Greek Yogurt", quantity: "500g", listType: "weekly", bucketLabel: "Dairy", completed: false },
    { id: "demo-groc-3", name: "Avocados", quantity: "3 pieces", listType: "weekly", bucketLabel: "Produce", completed: false },
    { id: "demo-groc-4", name: "Eggs", quantity: "12 pack", listType: "weekly", bucketLabel: "Dairy", completed: true },
    { id: "demo-groc-5", name: "Basmati Rice", quantity: "2 kg", listType: "monthly", bucketLabel: "Pantry", completed: false },
    { id: "demo-groc-6", name: "Olive Oil", quantity: "500 ml", listType: "monthly", bucketLabel: "Pantry", completed: true },
  ];

  const meals = [
    { id: "demo-meal-1", name: "Pancakes", type: "breakfast", day: weekdayName(0), dateStr: today, notes: "American / Breakfast · Prep 10 mins · ~360 kcal", ingredients: [] },
    { id: "demo-meal-2", name: "Chicken Shawarma", type: "lunch", day: weekdayName(0), dateStr: today, notes: "Arabic / Middle Eastern · Prep 20 mins · ~510 kcal", ingredients: [] },
    { id: "demo-meal-3", name: "Vegetable Stir Fry", type: "dinner", day: weekdayName(0), dateStr: today, notes: "Asian · Prep 15 mins · ~310 kcal", ingredients: [] },
    { id: "demo-meal-4", name: "Dosa", type: "breakfast", day: weekdayName(1), dateStr: tomorrow, notes: "South Indian · ~290 kcal", ingredients: [] },
    { id: "demo-meal-5", name: "Sadya", type: "lunch", day: weekdayName(1), dateStr: tomorrow, notes: "Kerala / South Indian · ~680 kcal", ingredients: [] },
    { id: "demo-meal-6", name: "Pasta", type: "dinner", day: weekdayName(2), dateStr: offsetDateStr(referenceDate, 2), notes: "Italian · ~470 kcal", ingredients: [] },
    { id: "demo-meal-7", name: "Ramen", type: "dinner", day: weekdayName(3), dateStr: in3Days, notes: "Japanese · ~490 kcal", ingredients: [] },
    { id: "demo-meal-8", name: "Grilled Salmon", type: "dinner", day: weekdayName(4), dateStr: offsetDateStr(referenceDate, 4), notes: "Western · ~410 kcal", ingredients: [] },
  ];

  const expenses = [
    { id: "demo-exp-1", type: "income", amount: 8500, currency: "AED", description: "Monthly Salary", category: "Salary", paymentMethod: "Bank Transfer", date: monthStart, note: "Direct deposit", source: "manual" },
    { id: "demo-exp-2", type: "expense", amount: 186.5, currency: "AED", description: "Weekly Groceries", category: "Groceries", paymentMethod: "Card", date: yesterday, note: "Fresh produce & dairy", source: "manual" },
    { id: "demo-exp-3", type: "expense", amount: 64, currency: "AED", description: "Coffee & Lunch", category: "Dining Out", paymentMethod: "Card", date: threeDaysAgo, note: "Team lunch", source: "manual" },
    { id: "demo-exp-4", type: "expense", amount: 210, currency: "AED", description: "Electricity & Water", category: "Utilities", paymentMethod: "Online", date: twoDaysAgo, note: "Monthly bill", source: "manual" },
  ];

  const notes = [
    { id: "demo-note-1", heading: "Weekly Priorities", description: "Focus on deep work in the morning, evening walk at 6 PM, and meal prep on Sunday.", attachments: [], createdAt: new Date(nowMs - 2 * 3600000).toISOString() },
    { id: "demo-note-2", heading: "Meal Ideas to Try", description: "Dosa with coconut chutney, Chicken Shawarma wraps, and homemade Pasta.", attachments: [], createdAt: new Date(nowMs - 28 * 3600000).toISOString() },
    { id: "demo-note-3", heading: "Gift Ideas", description: "Coffee grinder, hardcover cookbook, and scented candle.", attachments: [], createdAt: new Date(nowMs - 80 * 3600000).toISOString() },
  ];

  const profile = {
    full_name: "Zara Williams",
    email: "demo@minddo.local",
    avatar_url: "",
    weekly_grocery_budget: 200,
  };

  return { tasks, habits, completions, grocery, meals, expenses, notes, profile };
}

export function writeLocalDemoSeed(seed) {
  if (typeof localStorage === "undefined") return;
  localStorage.setItem(DEMO_KEYS.tasks, JSON.stringify(seed.tasks));
  localStorage.setItem(DEMO_KEYS.habits, JSON.stringify(seed.habits));
  localStorage.setItem(DEMO_KEYS.completions, JSON.stringify(seed.completions));
  localStorage.setItem(DEMO_KEYS.grocery, JSON.stringify(seed.grocery));
  localStorage.setItem(DEMO_KEYS.meals, JSON.stringify(seed.meals));
  localStorage.setItem(DEMO_KEYS.expenses, JSON.stringify(seed.expenses));
  localStorage.setItem(DEMO_KEYS.notes, JSON.stringify(seed.notes));
  localStorage.setItem(DEMO_KEYS.profile, JSON.stringify(seed.profile));
  localStorage.removeItem(DEMO_KEYS.samMessages);
}

export function readLocalDemoSlice(sliceKey, fallback = []) {
  try {
    if (typeof localStorage === "undefined") return fallback;
    const raw = localStorage.getItem(DEMO_KEYS[sliceKey]);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function writeLocalDemoSlice(sliceKey, data) {
  try {
    if (typeof localStorage === "undefined") return;
    localStorage.setItem(DEMO_KEYS[sliceKey], JSON.stringify(data));
  } catch {
    // ignore storage errors
  }
}

export function clearAllLocalDemoData() {
  try {
    if (typeof localStorage === "undefined") return;
    Object.values(DEMO_KEYS).forEach((k) => localStorage.removeItem(k));
    const toRemove = [];
    for (let i = 0; i < localStorage.length; i += 1) {
      const k = localStorage.key(i);
      if (k && (k.startsWith(DEMO_NS) || k.startsWith("tm.demo.") || k.startsWith("tm.sam_messages_demo-local-user"))) {
        toRemove.push(k);
      }
    }
    toRemove.forEach((k) => localStorage.removeItem(k));
  } catch {
    // ignore
  }
}
