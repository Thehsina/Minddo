import { parseUniversalCommand } from "./commandParserService";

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
  const dueToday = activeTasks.filter((t) => (t.dueDate || "").startsWith(todayStr));
  const overdue = activeTasks.filter((t) => t.dueDate && t.dueDate.slice(0, 10) < todayStr);

  // 1. "Add a task" (bare request)
  if (/^(add a task|new task|create a task|add task)$/i.test(lower)) {
    return {
      source: "local",
      replyText: "Sure! Tell me the task title and due date — or confirm below to add a quick task you can edit anytime.",
      intentType: "mutation",
      requiresConfirmation: true,
      confirmationPrompt: "Create this starter task?",
      actions: [
        {
          type: "CREATE_TASK",
          entities: {
            title: "Quick Task from Sam",
            dueDate: todayStr,
            priority: "Medium",
            category: "Personal",
          },
        },
      ],
    };
  }

  // 2. "What's on my plate?"
  if (/what'?s on my plate|my plate|today'?s overview|what do i have today|my agenda/i.test(lower)) {
    const parts = [];
    if (overdue.length > 0) {
      parts.push(`⚠️ Overdue (${overdue.length}): ${overdue.slice(0, 4).map((t) => t.title).join(", ")}`);
    }
    if (dueToday.length > 0) {
      parts.push(`✅ Due today (${dueToday.length}): ${dueToday.slice(0, 5).map((t) => t.title).join(", ")}`);
    } else if (overdue.length === 0) {
      parts.push("✅ No tasks strictly due today.");
    }
    const todayMeals = meals.filter((m) => (m.dateStr || "").startsWith(todayStr));
    if (todayMeals.length > 0) {
      parts.push(`🍽️ Meals today: ${todayMeals.map((m) => `${m.type}: ${m.name}`).join(" · ")}`);
    }
    const pendingGroceries = grocery.filter((g) => !g.completed);
    if (pendingGroceries.length > 0) {
      parts.push(`🛒 Groceries left: ${pendingGroceries.length} items`);
    }
    parts.push(`🔥 Active habits tracked: ${habits.filter((h) => !h.paused).length}`);

    return {
      source: "local",
      replyText: `Here's what's on your plate today:\n\n${parts.join("\n")}`,
      intentType: "query",
      requiresConfirmation: false,
      confirmationPrompt: null,
      actions: [],
    };
  }

  // 3. "Plan my week"
  if (/plan my week|weekly plan|plan week/i.test(lower)) {
    const upcoming = activeTasks
      .filter((t) => t.dueDate)
      .sort((a, b) => (a.dueDate || "").localeCompare(b.dueDate || ""))
      .slice(0, 6);

    const lines = upcoming.length
      ? upcoming.map((t) => `• ${t.dueDate.slice(0, 10)}: ${t.title} (${t.priority || "Normal"})`)
      : ["• No scheduled tasks yet for this week."];

    const suggestedActions = [];
    if (activeTasks.length === 0) {
      suggestedActions.push({
        type: "CREATE_TASK",
        entities: {
          title: "Weekly review & goal check",
          dueDate: todayStr,
          priority: "High",
          category: "Personal",
        },
      });
    }

    return {
      source: "local",
      replyText: `Here's your week at a glance (${activeTasks.length} active tasks, ${meals.length} planned meals):\n\n${lines.join("\n")}\n\nTip: Tackle overdue and High priority items first, then batch grocery shopping once.`,
      intentType: suggestedActions.length ? "mutation" : "query",
      requiresConfirmation: suggestedActions.length > 0,
      confirmationPrompt: suggestedActions.length ? "Want me to add a weekly review task?" : null,
      actions: suggestedActions,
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
    const topCats = Object.entries(catTotals)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([c, amt]) => `• ${c}: AED ${amt.toFixed(2)}`);

    return {
      source: "local",
      replyText: `Budget check for this month (${monthTx.length} transactions):\n\n• Income: AED ${income.toFixed(2)}\n• Expenses: AED ${spent.toFixed(2)}\n• Net balance: AED ${net.toFixed(2)}${topCats.length ? `\n\nTop spending categories:\n${topCats.join("\n")}` : ""}`,
      intentType: "query",
      requiresConfirmation: false,
      confirmationPrompt: null,
      actions: [],
    };
  }

  return null;
}

export async function processSamQuery({ message, chatHistory = [], contextData = {} }) {
  const rawText = (message || "").trim();
  if (!rawText) return null;

  const now = new Date();
  const today = now.toISOString().slice(0, 10);
  const weekday = now.toLocaleDateString("en-US", { weekday: "long" });

  const context = {
    today,
    weekday,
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
        chatHistory: (chatHistory || []).slice(-10),
        context,
      }),
    });

    if (res.ok) {
      const data = await res.json();
      if (data.success && data.data) {
        return {
          source: "openai",
          ...data.data,
        };
      }
    }

    if (res.status === 503 || res.status === 404) {
      console.info("[Sam Service] Server endpoint unavailable or OPENAI_API_KEY unconfigured. Using local assistant engine.");
    }
  } catch (err) {
    console.info("[Sam Service] Backend call skipped/fallback triggered:", err.message);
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

  return {
    source: "local",
    replyText: isMulti
      ? `I found ${actions.length} items in your message. Review and confirm below:`
      : isDelete
      ? "Please confirm if you want to proceed with this deletion."
      : "I extracted the action below. Tap Confirm to save it to Minddo:",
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
