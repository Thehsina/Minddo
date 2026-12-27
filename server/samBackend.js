/**
 * server/samBackend.js
 * Free, zero-OpenAI AI Backend for Minddo's Sam Assistant & Global Recipe Generator.
 * Order of providers:
 *   1. Google Gemini free tier (GEMINI_API_KEY) — primary
 *   2. Groq free tier (GROQ_API_KEY, llama-3.3-70b-versatile) — backup
 * Includes: per-user fair daily AI limit (20 new AI calls/day/user), 8s timeouts,
 * server-side recipe cache, strict JSON validation, and zero technical error leaks.
 */

const AI_DAILY_LIMIT = 20;
const REQUEST_TIMEOUT_MS = 8500;

// In-memory fair-use counter & recipe cache (reset on cold start; persistent cache lives in Supabase/localStorage)
const userDailyUsage = new Map();
const serverRecipeCache = new Map();

function todayKeyUtc() {
  return new Date().toISOString().slice(0, 10);
}

export function checkAndConsumeAiQuota(userId = "anon", limit = AI_DAILY_LIMIT) {
  const key = `${userId}__${todayKeyUtc()}`;
  const used = userDailyUsage.get(key) || 0;
  if (used >= limit) {
    return { allowed: false, used, remaining: 0, limit };
  }
  userDailyUsage.set(key, used + 1);
  return { allowed: true, used: used + 1, remaining: limit - (used + 1), limit };
}

function stripJsonFences(raw = "") {
  return String(raw || "")
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
}

async function fetchWithTimeout(url, options, timeoutMs = REQUEST_TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function callGemini({ systemPrompt, messages = [], apiKey, temperature = 0.1 }) {
  const contents = messages.map((m) => ({
    role: m.role === "assistant" ? "model" : "user",
    parts: [{ text: String(m.content || "") }],
  }));

  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
  const res = await fetchWithTimeout(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents,
      generationConfig: {
        temperature,
        responseMimeType: "application/json",
      },
    }),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`Gemini HTTP ${res.status}: ${body.slice(0, 180)}`);
  }

  const data = await res.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error("Gemini returned empty text");
  return { provider: "gemini", text };
}

async function callGroq({ systemPrompt, messages = [], apiKey, temperature = 0.1 }) {
  const res = await fetchWithTimeout("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: "llama-3.3-70b-versatile",
      messages: [{ role: "system", content: systemPrompt }, ...messages],
      temperature,
      response_format: { type: "json_object" },
    }),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`Groq HTTP ${res.status}: ${body.slice(0, 180)}`);
  }

  const data = await res.json();
  const text = data?.choices?.[0]?.message?.content;
  if (!text) throw new Error("Groq returned empty text");
  return { provider: "groq", text };
}

async function callFreeAiProviders({ systemPrompt, messages, geminiKey, groqKey, temperature = 0.1 }) {
  const errors = [];

  if (geminiKey) {
    try {
      return await callGemini({ systemPrompt, messages, apiKey: geminiKey, temperature });
    } catch (err) {
      console.warn("[Sam Free AI] Gemini unavailable, trying Groq backup:", err.message);
      errors.push(err.message);
    }
  }

  if (groqKey) {
    try {
      return await callGroq({ systemPrompt, messages, apiKey: groqKey, temperature });
    } catch (err) {
      console.warn("[Sam Free AI] Groq unavailable:", err.message);
      errors.push(err.message);
    }
  }

  if (!geminiKey && !groqKey) {
    const err = new Error("NO_FREE_AI_PROVIDER");
    err.code = "NO_FREE_AI_PROVIDER";
    throw err;
  }

  const err = new Error(errors.join(" | ") || "FREE_AI_FAILED");
  err.code = "FREE_AI_FAILED";
  throw err;
}

export async function processSamMessage({
  message,
  chatHistory = [],
  context = {},
  geminiKey = process.env.GEMINI_API_KEY,
  groqKey = process.env.GROQ_API_KEY,
  userId = "anon",
}) {
  if (!geminiKey && !groqKey) {
    return {
      fallback: true,
      error: "AI_UNAVAILABLE",
      message: "Using instant built-in assistant.",
    };
  }

  const quota = checkAndConsumeAiQuota(userId);
  if (!quota.allowed) {
    return {
      fallback: true,
      quotaExceeded: true,
      error: "FAIR_LIMIT_REACHED",
      message: "Using instant built-in assistant for today.",
    };
  }

  const todayStr = context.today || todayKeyUtc();
  const timezone = context.timezone || "UTC";
  const currency = context.currency || "AED";

  // Privacy-safe minimal context (no emails, no user passwords, no unnecessary personal details)
  const minimalContext = {
    today: todayStr,
    timezone,
    currency,
    tasksCount: (context.tasks || []).length,
    tasks: (context.tasks || []).slice(0, 25).map((t) => ({
      title: t.title,
      dueDate: t.dueDate,
      priority: t.priority,
      completed: t.completed,
    })),
    habitsCount: (context.habits || []).length,
    habits: (context.habits || []).slice(0, 15).map((h) => ({ name: h.name, frequency: h.frequency })),
    meals: (context.meals || []).slice(0, 20).map((m) => ({ day: m.day, type: m.type, name: m.name, dateStr: m.dateStr })),
    groceryCount: (context.grocery || []).filter((g) => !g.completed).length,
  };

  const systemPrompt = `You are Sam, the warm, concise AI assistant inside Minddo (never spell it "Mindo").
User locale: timezone=${timezone}, currency=${currency}, today=${todayStr}.
Minimal app context: ${JSON.stringify(minimalContext)}

Supported intents:
add_task, add_habit, add_expense, add_grocery, add_meal, plan_week, whats_on_my_plate, budget_check, organize_groceries, meal_ideas, general_question.

Rules:
- Understand natural English, bare commands ("Buy milk tomorrow", "Doctor appointment January 7", "Call parents Sunday 6pm", "Sadya lunch tomorrow"), and typos ("docter", "apointment", "tomorow").
- Strip command words and date/time phrases from title/mealName. Never return "Sadya For" or "Doctor appointment on January 7".
- Roll month/day dates forward to next year if already passed relative to ${todayStr}.
- Store exact meal dateStr (YYYY-MM-DD), NEVER past Monday of current week.
- Infer sensible category: doctor/dentist->Health, milk/groceries->Shopping, parents/mom/dad->Family, bill/salary/rent->Finance, work/meeting->Work.
- For habits like "drink 2L water daily", return clean name "Drink Water", target "2L", frequency "daily", category "Health".
- If essential info is missing (e.g. date for task, slot/day for meal, amount for expense), set mutation=false, actions=[], and ask a friendly follow-up question.
- Keep replies concise, helpful, and free of technical jargon.

Return ONLY valid JSON:
{
  "replyText": "Friendly short reply",
  "intent": "add_task|add_habit|add_expense|add_grocery|add_meal|plan_week|whats_on_my_plate|budget_check|organize_groceries|meal_ideas|general_question",
  "intentType": "CREATE_TASK|CREATE_HABIT|CREATE_EXPENSE|CREATE_GROCERY|CREATE_MEAL|QUERY_DAILY_PLAN|CASUAL_CONVERSATION|CLARIFICATION_REQUIRED",
  "resolvedDate": "${todayStr}",
  "mutation": boolean,
  "requiresConfirmation": boolean,
  "confirmationPrompt": null,
  "actions": [{ "type": "CREATE_TASK|CREATE_HABIT|CREATE_EXPENSE|CREATE_GROCERY|CREATE_MEAL|CREATE_NOTE|CREATE_REMINDER", "entities": {} }]
}`;

  const historyMsgs = (chatHistory || [])
    .filter((m) => m && (m.text || m.content))
    .slice(-6)
    .map((m) => ({
      role: m.role === "user" ? "user" : "assistant",
      content: String(m.text || m.content || "").slice(0, 500),
    }));

  const messages = [...historyMsgs];
  if (!messages.length || messages[messages.length - 1].content.trim() !== String(message).trim()) {
    messages.push({ role: "user", content: String(message).slice(0, 500) });
  }

  try {
    const result = await callFreeAiProviders({ systemPrompt, messages, geminiKey, groqKey, temperature: 0.1 });
    const parsed = JSON.parse(stripJsonFences(result.text));
    return {
      success: true,
      provider: result.provider,
      quotaRemaining: quota.remaining,
      data: parsed,
    };
  } catch (err) {
    console.warn("[Sam Free AI] Falling back cleanly:", err.message);
    return {
      fallback: true,
      error: "AI_UNAVAILABLE",
      message: "Using instant built-in assistant.",
    };
  }
}

export async function generateRecipeWithFreeAI({
  dishName,
  servings = 2,
  cuisineHint = "",
  forceRegenerate = false,
  geminiKey = process.env.GEMINI_API_KEY,
  groqKey = process.env.GROQ_API_KEY,
  userId = "anon",
}) {
  const cleanDish = String(dishName || "").trim();
  const safeServings = Math.max(1, Math.min(12, Number(servings) || 2));
  const cacheKey = `${cleanDish.toLowerCase()}__${safeServings}`;

  if (!forceRegenerate && serverRecipeCache.has(cacheKey)) {
    return { success: true, provider: "server_cache", cached: true, data: serverRecipeCache.get(cacheKey) };
  }

  if (!geminiKey && !groqKey) {
    return { fallback: true, error: "AI_UNAVAILABLE" };
  }

  const quota = checkAndConsumeAiQuota(userId);
  if (!quota.allowed) {
    return { fallback: true, quotaExceeded: true, error: "FAIR_LIMIT_REACHED" };
  }

  const systemPrompt = `You are a global chef inside Minddo. Create an authentic, practical, dish-specific recipe for ANY dish from any cuisine worldwide (Indian, Kerala, Tamil, Arabic, Middle Eastern, Western, Italian, Mexican, East Asian, Southeast Asian, African, desserts, snacks, breakfast).

Strict rules:
- Use REAL dish-specific ingredients with accurate numeric quantities & units. NEVER write "main ingredients", "seasonings", or "aromatics".
- Write clear, dish-specific cooking steps (4-7 steps). Never reuse generic boilerplate steps.
- Respect dietary traditions (e.g. Sadya, Dosa, Falafel, Pancakes are strictly vegetarian — never add meat).
- Realistic prepTime, cookTime, difficulty ("Easy"|"Medium"|"Hard"), servings (${safeServings}), caloriesApprox (realistic integer kcal per serving).

Return ONLY valid raw JSON:
{
  "recognized": true,
  "dishName": "Clean dish name",
  "cuisine": "e.g. Kerala / Italian / Arabic / Japanese / Mexican / American",
  "prepTime": "15 mins",
  "cookTime": "25 mins",
  "servings": ${safeServings},
  "difficulty": "Easy",
  "caloriesApprox": 420,
  "isApprox": false,
  "ingredients": [{ "name": "Specific ingredient", "quantity": "1", "unit": "cup" }],
  "steps": ["Specific step 1", "Specific step 2", "Specific step 3", "Specific step 4"]
}`;

  try {
    const result = await callFreeAiProviders({
      systemPrompt,
      messages: [
        {
          role: "user",
          content: `Dish: ${cleanDish}${cuisineHint ? ` (Cuisine hint: ${cuisineHint})` : ""}, Servings: ${safeServings}`,
        },
      ],
      geminiKey,
      groqKey,
      temperature: 0.2,
    });

    const parsed = JSON.parse(stripJsonFences(result.text));
    const hasBadPlaceholder = (parsed.ingredients || []).some((ing) =>
      /main ingredient|generic|placeholder/i.test(String(ing?.name || ""))
    );
    if (!parsed || !Array.isArray(parsed.ingredients) || parsed.ingredients.length < 2 || hasBadPlaceholder) {
      throw new Error("Invalid recipe structure from AI");
    }

    const normalized = {
      ...parsed,
      dishName: parsed.dishName || cleanDish,
      servings: safeServings,
      isApprox: Boolean(parsed.isApprox),
      source: result.provider,
    };
    serverRecipeCache.set(cacheKey, normalized);
    return { success: true, provider: result.provider, quotaRemaining: quota.remaining, data: normalized };
  } catch (err) {
    console.warn("[Recipe Free AI] Falling back cleanly:", err.message);
    return { fallback: true, error: "AI_UNAVAILABLE" };
  }
}
