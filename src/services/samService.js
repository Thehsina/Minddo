import { parseUniversalCommand, parseNaturalDate, parseTime, parseAmount, splitMultiCommands } from "./commandParserService";
import { getWeekdayName } from "../utils/dateUtils";
import { formatMoney } from "../utils/localeData";
import { getRecipeForDish } from "./recipeService";

/**
 * Sam Assistant Orchestrator Service
 * Connects frontend Sam UI to secure backend endpoint (/api/sam) powered by OpenAI Responses API
 * Falls back gracefully to local smart command parser if API key is unconfigured or server is unreachable.
 */

function handleSmartLocalPrompts(rawText, context) {
  const lower = rawText.toLowerCase().trim();
  const tasks = context.tasks || [];
  const grocery = context.grocery || [];
  const meals = context.meals || [];
  const expenses = context.expenses || [];
  const habits = context.habits || [];

  const activeTasks = tasks.filter((t) => !t.completed);
  const todayStr = context.today;
  const dueTodayAll = tasks.filter((t) => (t.dueDate || "").slice(0, 10) === todayStr);
  const dueTodayActive = dueTodayAll.filter((t) => !t.completed);
  const dueTodayDone = dueTodayAll.filter((t) => t.completed);
  const overdue = activeTasks.filter((t) => t.dueDate && t.dueDate.slice(0, 10) < todayStr);

  const activeHabits = habits.filter((h) => h && h.archived !== true && !h.paused);
  const todayDayShort = new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    ...(context.timezone ? { timeZone: context.timezone } : {}),
  }).format(new Date());
  const isHabitScheduledOn = (h, dayShort) => {
    if (h.frequency === "weekdays") return dayShort !== "Sat" && dayShort !== "Sun";
    if (h.frequency === "weekends") return dayShort === "Sat" || dayShort === "Sun";
    if (h.frequency === "custom") return Array.isArray(h.customDays) ? h.customDays.includes(dayShort) : true;
    return true;
  };
  const todaysHabits = activeHabits.filter((h) => isHabitScheduledOn(h, todayDayShort));
  const completions = context.completions || [];
  const todaysHabitsDone = todaysHabits.filter((h) =>
    completions.some((c) => c.habitId === h.id && c.completed && String(c.date || "").slice(0, 10) === todayStr)
  );

  // 1. "Add a task" (bare request) — ask user instead of creating a generic placeholder task
  if (/^(add a task|new task|create a task|add task)$/i.test(lower)) {
    return {
      source: "local",
      replyText:
        "What task should I add? Type it naturally (for example: \"Add a task Buy milk tomorrow\" or \"Call dentist at 3pm\"), or tap a quick suggestion below:",
      intentType: "clarification",
      requiresConfirmation: false,
      confirmationPrompt: null,
      quickOptions: [
        "Add a task Buy milk tomorrow",
        "Add a task Call dentist at 3pm",
        "Add a task Finish report today",
        "Add habit Drink water",
      ],
      actions: [],
    };
  }

  // 2. "What's on my plate?" — exact Dashboard parity
  if (/what'?s on my plate|my plate|today'?s overview|what do i have today|my agenda/i.test(lower)) {
    const parts = [];
    if (overdue.length > 0) {
      parts.push(`⚠️ Overdue (${overdue.length}): ${overdue.slice(0, 4).map((t) => t.title).join(", ")}${overdue.length > 4 ? ` +${overdue.length - 4} more` : ""}`);
    }
    if (dueTodayAll.length > 0) {
      const doneNote = dueTodayDone.length > 0 ? ` (${dueTodayDone.length} done, ${dueTodayActive.length} left)` : "";
      parts.push(`✅ Due today (${dueTodayAll.length}${doneNote}): ${dueTodayAll.slice(0, 5).map((t) => (t.completed ? `${t.title} (done)` : t.title)).join(", ")}`);
    } else {
      parts.push("✅ Due today (0): No tasks strictly due today.");
    }
    const todayWeekdayFull = new Intl.DateTimeFormat("en-US", {
      weekday: "long",
      ...(context.timezone ? { timeZone: context.timezone } : {}),
    }).format(new Date());
    const todayMeals = meals.filter(
      (m) =>
        (m.day && m.day.toLowerCase() === todayWeekdayFull.toLowerCase()) ||
        String(m.dateStr || "").slice(0, 10) === todayStr
    );
    if (todayMeals.length > 0) {
      parts.push(`🍽️ Meals today (${todayMeals.length}): ${todayMeals.map((m) => `${m.type}: ${m.name}`).join(" · ")}`);
    } else {
      parts.push("🍽️ Meals today: None planned yet.");
    }
    const pendingGroceries = grocery.filter((g) => !g.completed);
    parts.push(`🛒 Groceries left: ${pendingGroceries.length} item${pendingGroceries.length === 1 ? "" : "s"}`);
    parts.push(
      `🔥 Habits: ${todaysHabits.length} scheduled today (${todaysHabitsDone.length} done), ${activeHabits.length} active total`
    );

    return {
      source: "local",
      replyText: `Here's what's on your plate today (${tasks.length} total tasks · ${activeTasks.length} active):\n\n${parts.join("\n")}`,
      intentType: "query",
      requiresConfirmation: false,
      confirmationPrompt: null,
      actions: [],
    };
  }

  // 3. "Plan my week" — real 7-day plan (today + next 6 days), matching Dashboard/Tasks exactly
  if (/plan my week|weekly plan|plan week/i.test(lower)) {
    const [ty, tm, td] = todayStr.split("-").map(Number);
    const baseDate = new Date(ty, tm - 1, td, 12, 0, 0);
    const sections = [];

    if (overdue.length > 0) {
      sections.push(
        `⚠️ Overdue (${overdue.length}):\n${overdue.slice(0, 6).map((t) => `• ${t.dueDate.slice(0, 10)} — ${t.title} (${t.priority || "Medium"})`).join("\n")}`
      );
    }

    let weekTaskCount = 0;
    let busyDays = 0;
    let freeDays = 0;
    const dayLines = [];

    for (let i = 0; i < 7; i++) {
      const d = new Date(baseDate);
      d.setDate(baseDate.getDate() + i);
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, "0");
      const dayNum = String(d.getDate()).padStart(2, "0");
      const dStr = `${y}-${m}-${dayNum}`;
      const dayFull = d.toLocaleDateString("en-US", { weekday: "long" });
      const dayShort = d.toLocaleDateString("en-US", { weekday: "short" });
      const prettyDate = d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
      const dayLabel = i === 0 ? `Today · ${dayShort} ${prettyDate}` : i === 1 ? `Tomorrow · ${dayShort} ${prettyDate}` : `${dayShort} ${prettyDate}`;

      const dayTasks = activeTasks.filter((t) => String(t.dueDate || "").slice(0, 10) === dStr);
      const dayMeals = meals.filter((ml) => (ml.day || "").toLowerCase() === dayFull.toLowerCase());
      const dayHabitsCount = activeHabits.filter((h) => isHabitScheduledOn(h, dayShort)).length;

      weekTaskCount += dayTasks.length;
      if (dayTasks.length > 0) busyDays++;
      else freeDays++;

      const taskText = dayTasks.length
        ? dayTasks.map((t) => `${t.title} [${t.priority || "Medium"}]`).join(", ")
        : "Free (no tasks due)";
      const mealText = dayMeals.length
        ? ` · 🍽 ${dayMeals.map((ml) => ml.name).join(", ")}`
        : "";
      dayLines.push(`• ${dayLabel}: ${taskText}${mealText} · 🔥 ${dayHabitsCount} habits`);
    }

    sections.push(`📅 Next 7 days (${weekTaskCount} active tasks due · ${busyDays} busy / ${freeDays} free):\n${dayLines.join("\n")}`);
    sections.push(
      `Summary matching Dashboard: ${tasks.length} total · ${tasks.filter((t) => t.completed).length} done · ${activeTasks.length} active · ${overdue.length} overdue · ${activeHabits.length} active habits (${todaysHabits.length} today).`
    );

    return {
      source: "local",
      replyText: `Here is your real 7-day plan:\n\n${sections.join("\n\n")}`,
      intentType: "query",
      requiresConfirmation: false,
      confirmationPrompt: null,
      actions: [],
    };
  }

  // 4. "Organize my groceries"
  if (/organize my groceries|organize groceries|sort groceries|group groceries|grocery summary/i.test(lower)) {
    const pending = grocery.filter((g) => !g.completed);
    if (!pending.length) {
      return {
        source: "local",
        replyText: "Your grocery list is empty right now! Tell me items like 'Add milk, eggs, and spinach to grocery' and I'll add them for you.",
        intentType: "query",
        requiresConfirmation: false,
        confirmationPrompt: null,
        actions: [],
      };
    }

    const grouped = {};
    pending.forEach((item) => {
      const cat = item.bucketLabel || item.category || "Other";
      if (!grouped[cat]) grouped[cat] = [];
      grouped[cat].push(item.quantity ? `${item.name} (${item.quantity})` : item.name);
    });

    const summary = Object.entries(grouped)
      .map(([cat, list]) => `• ${cat} (${list.length}): ${list.join(", ")}`)
      .join("\n");

    return {
      source: "local",
      replyText: `Here are your ${pending.length} pending grocery items organized by section:\n\n${summary}`,
      intentType: "query",
      requiresConfirmation: false,
      confirmationPrompt: null,
      actions: [],
    };
  }

  // 5. "Meal ideas"
  if (/meal ideas|what should i eat|dinner ideas|lunch ideas|suggest.*meal/i.test(lower)) {
    const ideas = [
      "Grilled Chicken Salad (high protein, 20 min)",
      "Vegetable Stir Fry with Basmati Rice",
      "Avocado & Egg Sourdough Toast",
      "Baked Salmon with Roasted Broccoli",
    ];
    return {
      source: "local",
      replyText: `Here are a few quick meal ideas for this week:\n\n${ideas.map((i) => `• ${i}`).join("\n")}\n\nConfirm below to add "Vegetable Stir Fry" to your dinner plan, or tell me your preferred dish.`,
      intentType: "mutation",
      requiresConfirmation: true,
      confirmationPrompt: "Add Vegetable Stir Fry for today's dinner?",
      actions: [
        {
          type: "CREATE_MEAL",
          entities: {
            mealName: "Vegetable Stir Fry",
            mealType: "dinner",
            dateStr: todayStr,
            ingredients: [
              { name: "Mixed vegetables", quantity: "2", unit: "cups" },
              { name: "Basmati rice", quantity: "1", unit: "cup" },
              { name: "Soy sauce", quantity: "2", unit: "tbsp" },
            ],
          },
        },
      ],
    };
  }

  // 6. "Budget check"
  if (/budget check|my budget|spending summary|how much did i spend|money summary|expense check/i.test(lower)) {
    const nowMonth = todayStr.slice(0, 7);
    const monthTx = expenses.filter((e) => (e.date || "").startsWith(nowMonth));
    const income = monthTx.filter((e) => e.type === "income").reduce((s, e) => s + (Number(e.amount) || 0), 0);
    const spent = monthTx.filter((e) => e.type !== "income").reduce((s, e) => s + (Number(e.amount) || 0), 0);
    const net = income - spent;

    const catTotals = {};
    monthTx
      .filter((e) => e.type !== "income")
      .forEach((e) => {
        const c = e.category || "Other";
        catTotals[c] = (catTotals[c] || 0) + (Number(e.amount) || 0);
      });
    const fmt = (amt) => formatMoney(amt, context.currency || "AED", context.locale || "en-US");
    const sortedCats = Object.entries(catTotals).sort((a, b) => b[1] - a[1]);
    const topCats = sortedCats.map(([c, amt]) => `• ${c}: ${fmt(amt)}`);
    const catSum = sortedCats.reduce((s, [, amt]) => s + amt, 0);
    const reconcileDiff = Math.round((spent - catSum) * 100) / 100;
    if (Math.abs(reconcileDiff) >= 0.01) {
      topCats.push(`• Other / Uncategorized: ${fmt(reconcileDiff)}`);
    }

    return {
      source: "local",
      replyText: `Budget check for ${nowMonth} (${monthTx.length} transactions, ${context.currency || "AED"}):\n\n• Income: ${fmt(income)}\n• Expenses: ${fmt(spent)}\n• Net balance: ${fmt(net)}${topCats.length ? `\n\nAll spending categories (Total ${fmt(spent)}):\n${topCats.join("\n")}` : ""}`,
      intentType: "query",
      requiresConfirmation: false,
      confirmationPrompt: null,
      actions: [],
    };
  }

  return null;
}

export async function processSamQuery({ message, chatHistory = [], contextData = {}, pendingDraft = null }) {
  const rawText = (message || "").trim();
  if (!rawText) return null;

  const now = new Date();
  const today = contextData.today || now.toISOString().slice(0, 10);
  const weekday = now.toLocaleDateString("en-US", {
    weekday: "long",
    ...(contextData.timezone ? { timeZone: contextData.timezone } : {}),
  });

  const context = {
    today,
    weekday,
    country: contextData.country || "AE",
    timezone: contextData.timezone || "Asia/Dubai",
    currency: contextData.currency || "AED",
    locale: contextData.locale || "en-AE",
    tasks: contextData.tasks || [],
    grocery: contextData.grocery || [],
    habits: contextData.habits?.habits || contextData.habits || [],
    completions: contextData.habits?.completions || [],
    meals: contextData.meals || [],
    expenses: contextData.expenses || [],
    notes: contextData.notes || [],
  };

  try {
    const res = await fetch("/api/sam", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        message: rawText,
        chatHistory: (chatHistory || []).slice(-8),
        context,
        userId: contextData.userId || null,
      }),
    });

    if (res.ok) {
      const data = await res.json();
      if (data?.success && data?.data) {
        return {
          source: data.provider || "free_ai",
          ...data.data,
        };
      }
      // Graceful silent fallback when free AI quota finishes or provider is unavailable
      if (data?.fallback) {
        console.debug("[Sam Service] Using instant local assistant engine.");
      }
    }
  } catch {
    console.debug("[Sam Service] Using instant local assistant engine.");
  }

  // Multi-turn follow-up completion (e.g. User: "Add doctor appointment" -> Sam: "When?" -> User: "January 7")
  if (pendingDraft && pendingDraft.type) {
    const dInfo = parseNaturalDate(rawText, null, today);
    const tStr = parseTime(rawText, true);

    if (pendingDraft.type === "task" && dInfo.isExplicitDate) {
      return {
        source: "local",
        replyText: `Got it — I've updated "${pendingDraft.entities.title}" for ${dInfo.label}. Review and confirm below:`,
        intentType: "mutation",
        requiresConfirmation: true,
        confirmationPrompt: null,
        pendingDraft: null,
        actions: [
          {
            type: "CREATE_TASK",
            entities: {
              ...pendingDraft.entities,
              dueDate: dInfo.dateStr,
              dueDateLabel: dInfo.label,
              time: tStr || pendingDraft.entities.time || "",
            },
          },
        ],
      };
    }

    if (pendingDraft.type === "meal") {
      const lowerReply = rawText.toLowerCase();
      let slot = pendingDraft.entities.mealType || "";
      if (/\bbreakfast\b/.test(lowerReply)) slot = "breakfast";
      else if (/\blunch\b/.test(lowerReply)) slot = "lunch";
      else if (/\bdinner\b/.test(lowerReply)) slot = "dinner";
      else if (/\bsnack\b/.test(lowerReply)) slot = "snack";

      const nextDate = dInfo.isExplicitDate ? dInfo.dateStr : pendingDraft.entities.dateStr || today;
      const nextDay = dInfo.isExplicitDate ? dInfo.weekday : pendingDraft.entities.day || weekday;
      if (slot && (dInfo.isExplicitDate || pendingDraft.entities.isExplicitDate)) {
        return {
          source: "local",
          replyText: `Great — adding "${pendingDraft.entities.mealName}" for ${slot} on ${dInfo.isExplicitDate ? dInfo.label : nextDate}. Review and confirm below:`,
          intentType: "mutation",
          requiresConfirmation: true,
          confirmationPrompt: null,
          pendingDraft: null,
          actions: [
            {
              type: "CREATE_MEAL",
              entities: {
                ...pendingDraft.entities,
                mealType: slot,
                dateStr: nextDate,
                day: nextDay,
                isExplicitDate: true,
              },
            },
          ],
        };
      }
    }

    if (pendingDraft.type === "expense") {
      const amt = parseAmount(rawText);
      if (amt !== null && amt > 0) {
        return {
          source: "local",
          replyText: `Got it — ${pendingDraft.entities.title} for ${formatMoney(amt, context.currency, context.locale)}. Review and confirm below:`,
          intentType: "mutation",
          requiresConfirmation: true,
          confirmationPrompt: null,
          pendingDraft: null,
          actions: [
            {
              type: "CREATE_EXPENSE",
              entities: {
                ...pendingDraft.entities,
                amount: amt,
                currency: pendingDraft.entities.currency || context.currency,
                date: dInfo.isExplicitDate ? dInfo.dateStr : pendingDraft.entities.date || today,
              },
            },
          ],
        };
      }
    }
  }

  // Guard: never allow completing a habit on a future date via Sam (and never create a new habit from it!)
  if (/\b(mark|complete|completed|done|check\s+off|finish|finished)\b/i.test(rawText) && /\b(tomorrow|next\s+\w+|in\s+\d+\s+days?)\b/i.test(rawText)) {
    const dCheck = parseNaturalDate(rawText, null, context.today);
    const matchesHabit = (context.habits || []).some(
      (h) => h && h.name && rawText.toLowerCase().includes(String(h.name).toLowerCase())
    );
    if (dCheck.isExplicitDate && dCheck.dateStr > context.today && (matchesHabit || /\bhabit\b/i.test(rawText))) {
      return {
        source: "local",
        replyText: `Future days cannot be marked complete yet (${dCheck.label}). You can complete habits for today or past days only.`,
        intentType: "query",
        requiresConfirmation: false,
        confirmationPrompt: null,
        actions: [],
      };
    }
  }

  // STEP 1: ALWAYS segment message into intent clauses FIRST (newlines, " + ", ";", sentences, commas + "and")
  // Never let a single keyword (like "AED 3" in one clause) swallow the entire multi-intent message!
  const candidateClauses = splitMultiCommands(rawText);
  if (candidateClauses.length >= 2) {
    const collectedActions = [];
    const uncertainClauses = [];
    let attachedRecipe = null;
    for (const clause of candidateClauses) {
      // Handle meal+recipe clauses like "add ZZ quinoa recipe tomorrow dinner" cleanly
      const clauseHasMealSlot = /\b(breakfast|lunch|dinner|snack)\b/i.test(clause);
      const clauseHasRecipe = /\brecipe\b/i.test(clause);

      const subResults = parseUniversalCommand(
        clauseHasMealSlot && clauseHasRecipe ? clause.replace(/\brecipe\b/gi, "").replace(/\s+/g, " ").trim() : clause,
        {
          habits: context.habits,
          completions: context.completions,
          tasks: context.tasks,
          grocery: context.grocery,
          meals: context.meals,
          expenses: context.expenses,
          notes: context.notes,
          currency: context.currency,
          locale: context.locale,
          today: context.today,
          timezone: context.timezone,
          nowTime: contextData.nowTime,
        },
        []
      );
      let clauseMatched = false;
      for (const act of subResults || []) {
        if (!act || act.type === "query") continue;
        clauseMatched = true;
        const t = (act.type || "").toLowerCase();
        let actionType = "CREATE_TASK";
        if (t === "expense" || t === "income") actionType = "CREATE_EXPENSE";
        else if (t === "meal") actionType = "CREATE_MEAL";
        else if (t === "grocery") actionType = "CREATE_GROCERY";
        else if (t === "habit") actionType = "CREATE_HABIT";
        else if (t === "note") actionType = "CREATE_NOTE";
        // In multi-intent bundles, "Remind me to call clinic tomorrow 9am" becomes a scheduled Task
        // so it saves directly to Tasks with its date & time (matching Task/Meal/Habit/Expense preview counts).
        else if (t === "reminder") actionType = "CREATE_TASK";

        const entities = { ...(act.entities || {}) };
        if (t === "reminder") {
          entities.dueDate = entities.date || context.today;
          entities.priority = entities.priority || "Medium";
          entities.category = entities.category || "Personal";
        }
        if (actionType === "CREATE_MEAL" && entities.mealName) {
          entities.mealName = String(entities.mealName)
            .replace(/^(?:please\s+)?(?:add|create|make|cook|plan|put|log)\s+/i, "")
            .replace(/\b(?:recipe|meal|plan|planner)\b/gi, "")
            .replace(/\s+/g, " ")
            .trim();
          if (clauseHasRecipe && entities.mealName && !attachedRecipe) {
            const rec = await getRecipeForDish(entities.mealName, 2, { userId: contextData.userId || null });
            if (rec && rec.ingredients?.length > 0) {
              attachedRecipe = rec;
              entities.ingredients = rec.ingredients;
            }
          }
        }
        if (actionType === "CREATE_TASK" && entities.title) {
          entities.title = String(entities.title)
            .replace(/^(?:please\s+)?(?:add|create|remind\s+me(?:\s+to)?)\s+/i, "")
            .replace(/\s+task$/i, "")
            .trim();
        }
        if (actionType === "CREATE_EXPENSE" && entities.title) {
          entities.title = String(entities.title)
            .replace(/^(?:please\s+)?(?:add|create|log|record|spent|paid|bought\s+for)\s+/i, "")
            .replace(/\bexpense\b/gi, "")
            .replace(/\s+/g, " ")
            .trim();
        }
        if (actionType === "CREATE_TASK" && !entities.dueDate) {
          entities.dueDate = context.today;
        }
        collectedActions.push({ type: actionType, entities, rawItem: act });
      }
      if (!clauseMatched && clause.trim().length >= 2) {
        uncertainClauses.push(clause);
        // Surface an explicit ambiguous selector card instead of silently dropping or misclassifying!
        collectedActions.push({
          type: "AMBIGUOUS",
          entities: { title: clause.trim() },
          rawItem: {
            type: "ambiguous",
            entities: { title: clause.trim() },
            ambiguousOptions: [
              { label: "Task", type: "task" },
              { label: "Meal", type: "meal" },
              { label: "Habit", type: "habit" },
              { label: "Expense", type: "expense" },
              { label: "Grocery", type: "grocery" },
              { label: "Note", type: "note" },
            ],
          },
        });
      }
    }

    if (collectedActions.length >= 1) {
      const skippedNote =
        uncertainClauses.length > 0
          ? `\n\nI wasn't sure about: "${uncertainClauses.join('", "')}" — please tell me what you'd like to do with it.`
          : "";
      return {
        source: "local",
        replyText:
          (collectedActions.length > 1
            ? `I found ${collectedActions.length} items in your message. Review each card and tap Confirm to save all:`
            : "I extracted the item below. Review and tap Confirm:") + skippedNote,
        intentType: collectedActions.length > 1 ? "brain_dump" : "mutation",
        requiresConfirmation: true,
        confirmationPrompt:
          collectedActions.length > 1 ? "Review and edit each item before saving:" : null,
        recipe: attachedRecipe,
        actions: collectedActions,
      };
    }
  }

  // Compound recipe + optional meal plan + optional grocery list request
  // Handles:
  //   "Give me a chicken pasta recipe for dinner tomorrow and add its ingredients to my grocery list"
  //   "Sadya recipe lunch tomorrow add ingredients"
  //   "ramen dinner Friday grocery"
  const parseCompoundRecipeRequest = (text = "") => {
    const raw = String(text || "").trim().replace(/[?!.]+$/g, "").trim();
    const lowerText = raw.toLowerCase();
    const wantsGrocery = /\b(grocer(?:y|ies)|add\s+(?:its\s+|the\s+)?ingredients|shopping\s+list)\b/i.test(lowerText);
    const hasRecipeWord = /\b(recipe|how\s+to\s+make|how\s+do\s+i\s+make|ingredients)\b/i.test(lowerText);
    const slotMatch = lowerText.match(/\b(breakfast|lunch|dinner|snack)\b/i);
    const wantsMeal = Boolean(slotMatch);

    if (!wantsGrocery || (!hasRecipeWord && !wantsMeal)) {
      return null;
    }

    const mealType = slotMatch ? slotMatch[1].toLowerCase() : null;
    const dInfo = parseNaturalDate(raw, null, context.today);

    // Strip command, meal slot, date, and grocery clauses to isolate clean dish name
    let dish = raw
      .replace(/\b(?:and\s+)?(?:add|put|send|include)\s+(?:all\s+|its\s+|the\s+)?(?:ingredients(?:\s+to\s+(?:my\s+)?(?:grocery|groceries|shopping)(?:\s+list)?)?|(?:to\s+)?(?:my\s+)?(?:grocery|groceries|shopping)(?:\s+list)?)\b.*$/i, "")
      .replace(/\b(?:to\s+)?(?:my\s+)?(?:grocery|groceries|shopping)(?:\s+list)?\b/gi, "")
      .replace(/\b(?:please\s+)?(?:give\s+me|show\s+me|show|get|find|plan|cook|make|add|create|log|put|share|send)\b/gi, "")
      .replace(/\b(?:a|an|the|for|recipe|of|how\s+to|ingredients|its|with\s+grocery)\b/gi, "")
      .replace(/\b(?:breakfast|lunch|dinner|snack)\b/gi, "")
      .replace(/\b(?:today|tonight|tomorrow|yesterday|this\s+week|next\s+week|on|this|next|monday|tuesday|wednesday|thursday|friday|saturday|sunday|mon|tue|tues|wed|thu|thurs|fri|sat|sun)\b/gi, "")
      .replace(/\b\d{1,2}(?:st|nd|rd|th)?\s+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\b/gi, "")
      .replace(/\b(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\s+\d{1,2}(?:st|nd|rd|th)?\b/gi, "")
      .replace(/\band\s*$/i, "")
      .replace(/\s+/g, " ")
      .trim();

    if (!dish || dish.length < 2) return null;
    dish = dish
      .split(/\s+/)
      .map((w) => (w ? w[0].toUpperCase() + w.slice(1).toLowerCase() : ""))
      .join(" ");

    return {
      dishName: dish,
      mealType: mealType || "dinner",
      wantsMeal,
      dateStr: dInfo.isExplicitDate ? dInfo.dateStr : context.today,
      dateLabel: dInfo.isExplicitDate ? dInfo.label : "Today",
      wantsGrocery: true,
    };
  };

  const compound = parseCompoundRecipeRequest(rawText);
  if (compound) {
    const rec = await getRecipeForDish(compound.dishName, 2, { userId: contextData.userId || null });
    const cleanIngredients = Array.isArray(rec?.ingredients)
      ? rec.ingredients
          .filter((i) => i && i.name && i.name.trim().length > 1)
          .map((i) => {
            const qty = [i.quantity, i.unit].filter(Boolean).join(" ").trim();
            return qty ? `${i.name.trim()} (${qty})` : i.name.trim();
          })
      : [];

    const actions = [];
    if (compound.wantsMeal) {
      actions.push({
        type: "CREATE_MEAL",
        entities: {
          mealName: rec?.dishName || compound.dishName,
          mealType: compound.mealType,
          dateStr: compound.dateStr,
          day: getWeekdayName(compound.dateStr),
          servings: rec?.servings || 2,
          ingredients: rec?.ingredients || [],
        },
      });
    }
    if (cleanIngredients.length > 0) {
      actions.push({
        type: "CREATE_GROCERY",
        entities: {
          items: cleanIngredients,
          bucketLabel: "This Week",
          listType: "weekly",
        },
      });
    }

    const intro =
      rec && rec.ingredients?.length > 0
        ? `Here is the recipe for ${rec.dishName} (${rec.cuisine}${rec.isApprox ? " · approx" : ""}). Review and confirm below to ${compound.wantsMeal ? `save ${compound.mealType} for ${compound.dateLabel} and ` : ""}add ${cleanIngredients.length} ingredients to your grocery list:`
        : rec?.note || `I couldn't find a saved recipe for "${compound.dishName}" yet. You can still confirm the meal or add ingredients manually.`;

    return {
      source: rec?.source || "recipe_cache",
      replyText: intro,
      intentType: actions.length > 0 ? "brain_dump" : "query",
      requiresConfirmation: actions.length > 0,
      confirmationPrompt: actions.length > 0 ? "Review the items below and tap Confirm to save:" : null,
      recipe: rec && rec.ingredients?.length > 0 ? rec : null,
      actions,
    };
  }

  // First check direct recipe requests BEFORE any fallback or greeting!
  // Supports: "recipe for X", "X recipe", "give me X recipe", "show pasta recipe", "how to make X", "ingredients for X", "cook X"
  const extractDirectRecipeDish = (text = "") => {
    const cleaned = String(text || "")
      .trim()
      .replace(/[?!.]+$/g, "")
      .replace(/^(?:please\s+)?(?:add|create|log|put)\s+/i, "")
      .trim();
    if (!cleaned) return null;
    // Pattern A: "give me/show/get recipe for X" or "recipe for/of X"
    let m = cleaned.match(/^(?:please\s+)?(?:give\s+me|show\s+me|show|get|find|what(?:'s|\s+is)|share|send)?\s*(?:a|the|an)?\s*recipe\s+(?:for|of)\s+(.+)$/i);
    if (m?.[1]) return m[1].trim();
    // Pattern B: "give me pasta recipe", "show sadya recipe", "pasta recipe"
    m = cleaned.match(/^(?:please\s+)?(?:(?:give\s+me|show\s+me|show|get|find|want|need)\s+(?:a|the|an)?\s*)?(.+?)\s+recipe$/i);
    if (m?.[1] && !/^(a|the|my|any|some|new|good|quick|easy)$/i.test(m[1].trim())) {
      return m[1].trim();
    }
    // Pattern C: "how to make/cook X" or "how do i make X"
    m = cleaned.match(/^(?:how\s+(?:to|do\s+i|can\s+i)\s+(?:make|cook|prepare))\s+(.+)$/i);
    if (m?.[1]) return m[1].trim();
    // Pattern D: "ingredients for X"
    m = cleaned.match(/^(?:what\s+are\s+(?:the\s+)?)?ingredients\s+(?:for|of)\s+(.+)$/i);
    if (m?.[1]) return m[1].trim();
    // Pattern E: "cook X" (only when NOT a meal slot command like "cook pasta for dinner")
    m = cleaned.match(/^cook\s+(.+)$/i);
    if (m?.[1] && !/\b(breakfast|lunch|dinner|snack|tomorrow|today|tonight|monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/i.test(m[1])) {
      return m[1].trim();
    }
    return null;
  };

  const requestedDish = extractDirectRecipeDish(rawText);
  if (requestedDish) {
    const rec = await getRecipeForDish(requestedDish, 2, { userId: contextData.userId || null });
    if (rec && rec.ingredients?.length > 0) {
      return {
        source: rec.source || "recipe_cache",
        replyText: `Here is the recipe for ${rec.dishName} (${rec.cuisine}${rec.isApprox ? " · approx" : ""}):`,
        intentType: "query",
        requiresConfirmation: false,
        confirmationPrompt: null,
        recipe: rec,
        actions: [],
      };
    }
    return {
      source: "recipe_cache",
      replyText: rec?.note || `I don't have a saved recipe for "${requestedDish}" yet. You can add it to Meal Planner or try another dish!`,
      intentType: "query",
      requiresConfirmation: false,
      confirmationPrompt: null,
      actions: [],
    };
  }

  // First check high-priority smart local prompt handlers
  const smartReply = handleSmartLocalPrompts(rawText, context);
  if (smartReply) return smartReply;

  // Graceful Local Fallback Engine
  const localResults = parseUniversalCommand(
    rawText,
    {
      habits: context.habits,
      completions: context.completions,
      tasks: context.tasks,
      grocery: context.grocery,
      meals: context.meals,
      expenses: context.expenses,
      notes: context.notes,
      currency: context.currency,
      locale: context.locale,
      today: context.today,
      timezone: context.timezone,
    },
    (chatHistory || []).slice(-10)
  );

  if (!localResults || localResults.length === 0) {
    return {
      source: "local",
      replyText:
        "I'm not sure what you'd like to do yet. Try one of the quick chips below like 'What's on my plate?', 'Organize my groceries', or 'Budget check'.",
      intentType: "casual",
      requiresConfirmation: false,
      confirmationPrompt: null,
      actions: [],
    };
  }

  const queries = localResults.filter((r) => r.type === "query");
  const actions = localResults.filter((r) => r.type !== "query");

  if (queries.length > 0) {
    const combinedAnswer = queries.map((q) => q.answer).join("\n\n");
    return {
      source: "local",
      replyText: combinedAnswer,
      intentType: "query",
      requiresConfirmation: false,
      confirmationPrompt: null,
      actions: [],
    };
  }

  const isMulti = actions.length > 1;
  const isDelete = actions.some(
    (a) => a.type?.toLowerCase().includes("delete") || a.type?.toLowerCase().includes("clear")
  );
  const isAmbiguous = actions.some((a) => a.type === "ambiguous");

  let intentType = "mutation";
  if (isMulti) intentType = "brain_dump";
  if (isDelete) intentType = "confirmation";
  if (isAmbiguous) intentType = "clarification";

  // Safety guard: never save a garbled multi-intent sentence as a single expense title
  if (
    actions.length === 1 &&
    (actions[0].type === "expense" || actions[0].type === "income") &&
    String(actions[0].entities?.title || "").split(/\s+/).length >= 7 &&
    /[,;]/.test(rawText) &&
    /\b(doctor|dentist|appointment|habit|dinner|lunch|breakfast|recipe)\b/i.test(rawText)
  ) {
    return {
      source: "local",
      replyText: "I noticed several items in your message. Could you separate them with semicolons or send them one at a time so each saves accurately?",
      intentType: "clarification",
      requiresConfirmation: false,
      confirmationPrompt: null,
      actions: [],
    };
  }

  // Ask friendly follow-up instead of silently guessing today when a task has no date
  if (actions.length === 1 && actions[0].type === "task" && !actions[0].entities?.isExplicitDate) {
    const taskTitle = actions[0].entities?.title || "this task";
    return {
      source: "local",
      replyText: `Sure! When would you like to schedule "${taskTitle}"? (e.g. "today", "tomorrow", "January 7", or "next Sunday at 6pm")`,
      intentType: "clarification",
      requiresConfirmation: false,
      confirmationPrompt: null,
      quickOptions: ["Today", "Tomorrow", "Next Monday", "In 3 days"],
      pendingDraft: {
        type: "task",
        entities: actions[0].entities,
      },
      actions: [],
    };
  }

  const mappedActions = actions.map((act) => {
    let actionType = "CREATE_TASK";
    const t = (act.type || "").toLowerCase();
    if (t === "expense" || t === "income") actionType = "CREATE_EXPENSE";
    else if (t === "meal") actionType = "CREATE_MEAL";
    else if (t === "grocery") actionType = "CREATE_GROCERY";
    else if (t === "habit") actionType = "CREATE_HABIT";
    else if (t === "note") actionType = "CREATE_NOTE";
    else if (t === "reminder") actionType = "CREATE_REMINDER";
    else if (t === "task") actionType = "CREATE_TASK";

    return {
      type: actionType,
      entities: act.entities || {},
      rawItem: act,
    };
  });

  const movedNote = actions.some((a) => a.entities?.movedToTomorrow)
    ? "\n\nNote: A time earlier today had already passed, so I moved it to tomorrow at the same time."
    : "";

  return {
    source: "local",
    replyText: (isMulti
      ? `I found ${actions.length} items in your message. Review and confirm below:`
      : isDelete
      ? "Please confirm if you want to proceed with this deletion."
      : "I extracted the action below. Tap Confirm to save it to Minddo:") + movedNote,
    intentType,
    requiresConfirmation: isMulti || isDelete || isAmbiguous,
    confirmationPrompt: isMulti
      ? "Here is what I found. Should I save these to Minddo?"
      : isDelete
      ? "Are you sure you want to execute this action?"
      : null,
    actions: mappedActions,
  };
}
