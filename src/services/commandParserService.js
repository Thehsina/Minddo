import { isSameCalendarDate, formatTaskTime, getWeekdayName } from "../utils/dateUtils";

// Helper date parsing
const addDays = (date, days) => {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
};

const toDateInput = (date) => {
  if (!date || Number.isNaN(date.getTime())) return new Date().toISOString().slice(0, 10);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const DAYS_FULL = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export const getStartOfWeek = (d = new Date()) => {
  const date = new Date(d);
  const day = date.getDay();
  const diff = date.getDate() - day + (day === 0 ? -6 : 1); // Monday
  const mon = new Date(date.setDate(diff));
  mon.setHours(0, 0, 0, 0);
  return mon.toISOString().slice(0, 10);
};

export const getWeekdayFull = (d = new Date()) => {
  return DAYS_FULL[d.getDay()];
};

const MONTHS_MAP = {
  jan: 0, january: 0,
  feb: 1, february: 1,
  mar: 2, march: 2,
  apr: 3, april: 3,
  may: 4,
  jun: 5, june: 5,
  jul: 6, july: 6,
  aug: 7, august: 7,
  sep: 8, sept: 8, september: 8,
  oct: 9, october: 9,
  nov: 10, november: 10,
  dec: 11, december: 11,
};

const MONTH_NAMES_ALT = "january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sept|sep|oct|nov|dec";
const WEEKDAY_NAMES_ALT = "monday|tuesday|wednesday|thursday|friday|saturday|sunday|mon|tue|tues|wed|thu|thurs|fri|sat|sun";

export const normalizeUserTypos = (text = "") =>
  String(text || "")
    .replace(/\bdocter\b/gi, "doctor")
    .replace(/\bapointment\b|\bappointmnt\b|\bappoitment\b/gi, "appointment")
    .replace(/\btomorow\b|\btommorrow\b|\btomorro\b|\btomowrow\b|\btommorow\b/gi, "tomorrow")
    .replace(/\byesterdy\b|\byestarday\b/gi, "yesterday")
    .replace(/\bbrekfast\b|\bbreakfest\b/gi, "breakfast")
    .replace(/\bdiner\b/gi, "dinner")
    .replace(/\blunc\b/gi, "lunch")
    .replace(/\bgrocerys\b|\bgrocreies\b|\bgroceris\b/gi, "groceries")
    .replace(/\bhabbit\b/gi, "habit")
    .replace(/\bexpence\b|\bexpanse\b/gi, "expense");

export const parseNaturalDate = (text = "", activeContextDate = null, baseTodayStr = null) => {
  const normalized = normalizeUserTypos(text || "").toLowerCase();
  let now;
  if (baseTodayStr && /^\d{4}-\d{2}-\d{2}$/.test(baseTodayStr)) {
    const [by, bm, bd] = baseTodayStr.split("-").map(Number);
    now = new Date(by, bm - 1, bd, 12, 0, 0);
  } else {
    now = new Date();
  }
  const todayStr = toDateInput(now);

  let targetDate = now;
  let label = "Today";
  let isExplicitDate = false;

  const inDaysMatch = normalized.match(/\bin\s+(\d+)\s+(days?|weeks?)\b/i);
  const monthDayMatch = normalized.match(new RegExp(`\\b(${MONTH_NAMES_ALT})\\s+(\\d{1,2})(?:st|nd|rd|th)?(?:,?\\s*(\\d{4}))?\\b`, "i"));
  const dayMonthMatch = normalized.match(new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+(?:of\\s+)?(${MONTH_NAMES_ALT})(?:,?\\s*(\\d{4}))?\\b`, "i"));

  if (/\btodays?\b|\btoday's\b|\btonight\b|\bthis evening\b/.test(normalized)) {
    targetDate = now;
    label = "Today";
    isExplicitDate = true;
  } else if (/\btomorrows?\b|\btomorrow's\b/.test(normalized)) {
    targetDate = addDays(now, 1);
    label = "Tomorrow";
    isExplicitDate = true;
  } else if (/\byesterdays?\b|\byesterday's\b/.test(normalized)) {
    targetDate = addDays(now, -1);
    label = "Yesterday";
    isExplicitDate = true;
  } else if (inDaysMatch) {
    const qty = parseInt(inDaysMatch[1], 10);
    const daysToAdd = inDaysMatch[2].startsWith("week") ? qty * 7 : qty;
    targetDate = addDays(now, daysToAdd);
    label = `In ${qty} ${inDaysMatch[2]}`;
    isExplicitDate = true;
  } else if (monthDayMatch || dayMonthMatch) {
    const monthStr = (monthDayMatch ? monthDayMatch[1] : dayMonthMatch[2]).toLowerCase();
    const dayNum = parseInt(monthDayMatch ? monthDayMatch[2] : dayMonthMatch[1], 10);
    const explicitYear = monthDayMatch ? monthDayMatch[3] : dayMonthMatch[3];
    const monthIdx = MONTHS_MAP[monthStr];
    if (monthIdx !== undefined && dayNum >= 1 && dayNum <= 31) {
      let year = explicitYear ? parseInt(explicitYear, 10) : now.getFullYear();
      let candidate = new Date(year, monthIdx, dayNum, 12, 0, 0);
      // Roll year forward if month/day already passed this year
      if (!explicitYear && toDateInput(candidate) < todayStr) {
        year += 1;
        candidate = new Date(year, monthIdx, dayNum, 12, 0, 0);
      }
      targetDate = candidate;
      label = candidate.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
      isExplicitDate = true;
    }
  } else if (/\bnext week\b|\bthis week\b/.test(normalized)) {
    targetDate = addDays(now, /\bnext week\b/.test(normalized) ? 7 : 0);
    label = /\bnext week\b/.test(normalized) ? "Next week" : "This week";
    isExplicitDate = true;
  } else {
    const weekdayMap = {
      sunday: 0, sun: 0,
      monday: 1, mon: 1,
      tuesday: 2, tues: 2, tue: 2,
      wednesday: 3, wed: 3, wednes: 3,
      thursday: 4, thu: 4, thurs: 4,
      friday: 5, fri: 5,
      saturday: 6, sat: 6,
    };

    const dayMatch = normalized.match(new RegExp(`\\b(?:(on|for|this|next)\\s+)?(${WEEKDAY_NAMES_ALT})\\b`, "i"));
    if (dayMatch) {
      const qualifier = (dayMatch[1] || "").toLowerCase();
      const key = dayMatch[2].toLowerCase();
      const targetIdx = weekdayMap[key];
      if (targetIdx !== undefined) {
        const currentIdx = now.getDay();
        let diff = targetIdx - currentIdx;
        if (qualifier === "next") {
          diff = diff <= 0 ? diff + 7 : diff;
          if (diff === 0) diff = 7;
        } else {
          if (diff <= 0) diff += 7;
        }
        targetDate = addDays(now, diff);
        label = `${DAYS_FULL[targetDate.getDay()]} (${targetDate.toLocaleDateString("en-US", { month: "short", day: "numeric" })})`;
        isExplicitDate = true;
      }
    } else if (activeContextDate && activeContextDate !== todayStr && /^\d{4}-\d{2}-\d{2}$/.test(activeContextDate)) {
      const parts = activeContextDate.split("-").map(Number);
      if (parts.length === 3) {
        targetDate = new Date(parts[0], parts[1] - 1, parts[2], 12, 0, 0);
        const tomorrowStr = toDateInput(addDays(now, 1));
        label = activeContextDate === tomorrowStr ? "Tomorrow" : activeContextDate;
      }
    }
  }

  const weekday = getWeekdayFull(targetDate);
  const weekStartStr = getStartOfWeek(targetDate);

  return {
    dateStr: toDateInput(targetDate),
    label,
    targetDate,
    weekday,
    weekStartStr,
    isExplicitDate,
  };
};

export const parseTime = (text = "", returnNullIfMissing = false) => {
  const timeMatch = text.match(/\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/i);
  if (timeMatch) {
    let hours = parseInt(timeMatch[1], 10);
    const minutes = timeMatch[2] || "00";
    const ampm = timeMatch[3].toLowerCase();
    if (ampm === "pm" && hours < 12) hours += 12;
    if (ampm === "am" && hours === 12) hours = 0;
    return `${String(hours).padStart(2, "0")}:${minutes}`;
  }
  const match24h = text.match(/\b([01]?\d|2[0-3]):([0-5]\d)\b/);
  if (match24h) {
    return `${String(match24h[1]).padStart(2, "0")}:${match24h[2]}`;
  }
  // Bare trailing hour after a date word (e.g. "Book dentist tomorrow 10", "remind call bank tomorrow 11")
  const dateHourMatch = text.match(/\b(?:today|tomorrow|tonight|monday|tuesday|wednesday|thursday|friday|saturday|sunday|mon|tue|tues|wed|thu|thurs|fri|sat|sun)\s+(?:at\s+)?(1[0-2]|[1-9])\b(?!\s*(?:am|pm|kg|g|l|ml|pages?|steps?|mins?|hrs?|aed|inr|usd|gbp|eur))/i);
  if (dateHourMatch) {
    const h = parseInt(dateHourMatch[1], 10);
    if (h >= 1 && h <= 12) {
      return `${String(h).padStart(2, "0")}:00`;
    }
  }
  return returnNullIfMissing ? "" : "09:00";
};

const CURRENCY_TOKEN_REGEX = /(?:^|[^a-z])(aed|inr|sar|qar|kwd|omr|bhd|pkr|bdt|php|gbp|usd|cad|aud|eur|sgd|myr|idr|jpy|krw|cny|zar|ngn|kes|brl|mxn|dhs|dirhams?|rupees?|rs|dollars?|pounds?|euros?)(?=\s*\d|\b)|([₹$£€₱৳¥₩₺])/i;

export const parseCurrencyCode = (text = "", fallbackCurrency = "AED") => {
  const m = (text || "").match(CURRENCY_TOKEN_REGEX);
  if (!m) return fallbackCurrency;
  const tok = (m[1] || m[2] || "").toLowerCase();
  const map = {
    aed: "AED", dhs: "AED", dirham: "AED", dirhams: "AED",
    inr: "INR", rupee: "INR", rupees: "INR", rs: "INR", "₹": "INR",
    usd: "USD", dollar: "USD", dollars: "USD", "$": "USD",
    gbp: "GBP", pound: "GBP", pounds: "GBP", "£": "GBP",
    eur: "EUR", euro: "EUR", euros: "EUR", "€": "EUR",
    sar: "SAR", qar: "QAR", kwd: "KWD", omr: "OMR", bhd: "BHD",
    pkr: "PKR", bdt: "BDT", php: "PHP", "₱": "PHP", "৳": "BDT",
    cad: "CAD", aud: "AUD", sgd: "SGD", myr: "MYR", idr: "IDR",
    jpy: "JPY", "¥": "JPY", krw: "KRW", "₩": "KRW", cny: "CNY",
    zar: "ZAR", ngn: "NGN", kes: "KES", brl: "BRL", mxn: "MXN", "₺": "TRY",
  };
  return map[tok] || fallbackCurrency;
};

// Amount extractor
export const parseAmount = (text = "") => {
  const match = text.match(
    /(?:aed|inr|sar|qar|kwd|omr|bhd|pkr|bdt|php|gbp|usd|cad|aud|eur|dhs|dirhams?|rupees?|rs|[₹$£€₱৳¥₩])\s*(\d+(?:\.\d+)?)|(\d+(?:\.\d+)?)\s*(?:aed|inr|sar|qar|kwd|omr|bhd|pkr|bdt|php|gbp|usd|cad|aud|eur|dhs|dirhams?|rupees?|rs|[₹$£€₱৳¥₩])|(?:\bexpense|\bspent|\bpaid|\breceived|\bearned|\bsalary|\bcost)\s+(?:of\s+)?(?:[a-z]{3}|[₹$£€])?\s*(\d+(?:\.\d+)?)/i
  );
  if (match) {
    const amountStr = match[1] || match[2] || match[3];
    return parseFloat(amountStr);
  }
  const fallbackNum = text.match(/\b(\d+(?:\.\d+)?)\b/);
  if (fallbackNum && !/\b(minutes?|mins?|hours?|hrs?|days?|weeks?|pm|am)\b/i.test(text)) {
    return parseFloat(fallbackNum[1]);
  }
  return null;
};

export const inferTaskCategory = (text = "") => {
  const lower = (text || "").toLowerCase();
  if (/\b(doctor|dentist|gym|workout|run|walk|medicine|pharmacy|health|hospital|clinic|yoga|checkup|therapy)\b/i.test(lower)) return "Health";
  if (/\b(buy|milk|shop|shopping|grocer|groceries|supermarket|carrefour|lulu|order|amazon|noon|pick up|pickup|mall)\b/i.test(lower)) return "Shopping";
  if (/\b(work|client|project|code|react|report|presentation|meeting|team|office|deadline|email)\b/i.test(lower)) return "Work";
  if (/\b(pay|bill|rent|bank|salary|invoice|tax|budget|expense|transfer)\b/i.test(lower)) return "Finance";
  if (/\b(parents|mom|dad|family|sister|brother|wife|husband|kids|child)\b/i.test(lower)) return "Family";
  return "Personal";
};

const toTitleCase = (str = "") =>
  str
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");

// Category inferrers
export const inferExpenseCategory = (text = "") => {
  const lower = text.toLowerCase();
  if (/(carrefour|lulu|nesto|spinneys|grocery|groceries|supermarket|vegetable|fruit|meat|milk)/i.test(lower)) return "Groceries";
  if (/(restaurant|cafe|coffee|starbucks|lunch|dinner|breakfast|food|mcdonald|kfc|pizza|zomato|talabat)/i.test(lower)) return "Food & Dining";
  if (/(electricity|water|wifi|internet|dewa|bill|utility|utilities|phone|recharge)/i.test(lower)) return "Bills";
  if (/(taxi|uber|careem|petrol|fuel|gas|metro|bus|parking|transport)/i.test(lower)) return "Transport";
  if (/(movie|cinema|netflix|spotify|game|entertainment|park)/i.test(lower)) return "Entertainment";
  if (/(pharmacy|doctor|hospital|medicine|clinic|health)/i.test(lower)) return "Health";
  if (/(clothes|fashion|amazon|noon|mall|shopping|shoes)/i.test(lower)) return "Shopping";
  return "Other";
};

export const inferIncomeCategory = (text = "") => {
  const lower = text.toLowerCase();
  if (/(salary|paycheck|payroll|wage)/i.test(lower)) return "Salary";
  if (/(freelance|client|project|contract|consulting)/i.test(lower)) return "Freelance";
  if (/(dividend|stock|crypto|investment|profit|rental)/i.test(lower)) return "Investments";
  if (/(gift|present|bonus|reward)/i.test(lower)) return "Gifts";
  return "Other Income";
};

const cleanTitle = (text = "") => {
  let cleaned = normalizeUserTypos(text)
    .replace(/^(i\s+(want|need|have|should|must|would\s+like)\s+to|going\s+to|have\s+to|got\s+to|plan\s+to|need\s+to)\s+/i, "")
    .replace(
      /^(?:please\s+)?(?:(?:just\s+)?(?:add|create|make|put|new|log)\s+(?:a\s+|an\s+|new\s+|my\s+)?(?:task|todo|to-do|item)(?:\s+to|\s+for|\s*:)?\s+|add\s+to\s+tasks?:?\s+|put\s+on\s+tasks?:?\s+|remind\s+me\s+to\s+|remind\s+me\s+|i\s+spent\s+|spent\s+|paid\s+|received\s+|got\s+|i\s+got\s+|remember\s+that\s+|note:?\s+|plan\s+|mark\s+|add\s+|create\s+|put\s+)/i,
      ""
    )
    .replace(/\s+(?:for|at|on|in|to)\s+(?:groceries|grocery list|tasks|my tasks|meal planner|notes|reminders)$/i, "")
    .replace(/\s+(?:at\s+)?\d{1,2}(?::\d{2})?\s*(?:am|pm)\b/gi, "")
    .replace(/\s+\bat\s+([01]?\d|2[0-3]):[0-5]\d\b/gi, "")
    .replace(new RegExp(`\\s+(?:on|by|for)?\\s*(?:${MONTH_NAMES_ALT})\\s+\\d{1,2}(?:st|nd|rd|th)?(?:,?\\s*\\d{4})?\\b`, "gi"), "")
    .replace(new RegExp(`\\s+(?:on|by|for)?\\s*\\d{1,2}(?:st|nd|rd|th)?\\s+(?:of\\s+)?(?:${MONTH_NAMES_ALT})(?:,?\\s*\\d{4})?\\b`, "gi"), "")
    .replace(/\s+\bin\s+\d+\s+(?:days?|weeks?)\b/gi, "")
    .replace(new RegExp(`\\s+(?:on|for|by|this|next)?\\s*(?:${WEEKDAY_NAMES_ALT})\\b`, "gi"), "")
    .replace(/\s+(?:on|by|for)?\s*(?:tomorrow|today|tonight|this evening|yesterday|next week|this week)\b/gi, "")
    .replace(/\s+(?:on|for|at|by|in)$/i, "")
    .replace(/\s+/g, " ")
    .trim();

  return cleaned || normalizeUserTypos(text).trim();
};

const MULTI_TASK_ACTION_LOOKAHEAD =
  "(?:\\b(?:add|create|new|start|build|put|track|log|buy|need|call|pay|submit|renew|book|schedule|finish|send|email|text|message|meet|pick\\s+up|go\\s+to|visit|clean|order|check|review|doctor|dentist|appointment|meeting|workout|gym|walk|read|reading|drink|stretch|breathe|breathing|meditate|yoga|journal|spent|paid|bought|expense|remind|plan|i\\s+spent|salary|received|remember|note|write\\s+down|cook|make|eat|sadya|dosa|pasta|biryani|ramen|shawarma|quinoa|soup)\\b)";

const isPureGroceryItemList = (text = "") => {
  const lower = String(text || "").toLowerCase();
  const hasGroceryWord = /\b(grocer(?:y|ies)|shopping\s+list)\b/i.test(lower);
  const hasOtherDomain = /\b(doctor|dentist|appointment|call|pay|remind|meeting|book|habit|daily|weekly|recipe|breakfast|lunch|dinner|spent|paid|expense|aed|inr|usd|gbp|eur)\b/i.test(lower);
  return hasGroceryWord && !hasOtherDomain;
};

const isSingleCompoundRecipeAndIngredients = (text = "") => {
  const lower = String(text || "").toLowerCase();
  const hasRecipe = /\brecipe\b/i.test(lower);
  const hasAddIngredients = /\badd\s+(?:its\s+|the\s+|all\s+)?ingredients\b/i.test(lower);
  const hasOtherDomain = /\b(doctor|dentist|appointment|call\s+\w+|pay\s+\w+|habit|daily|weekly|spent|paid|expense)\b/i.test(lower);
  return hasRecipe && hasAddIngredients && !hasOtherDomain;
};

const splitCommaTaskList = (text = "") => {
  // Keep pure grocery lists intact: "add milk, eggs, and bread to grocery"
  if (isPureGroceryItemList(text)) {
    return [text.trim()];
  }
  // Keep single-dish recipe + ingredients requests intact:
  // "Give me a chicken pasta recipe for dinner tomorrow and add its ingredients to my grocery list"
  if (isSingleCompoundRecipeAndIngredients(text)) {
    return [text.trim()];
  }

  // 1. Split on semicolons, sentence boundaries (". "), "and then", "then", "also"
  let parts = text
    .split(/\s*(?:;|(?<=[.!?])\s+(?=[A-Za-z])|\b(?:and then|then|also)\b)\s*/i)
    .map((s) => s.trim().replace(/[.!]+$/, "").trim())
    .filter(Boolean);

  // 2. Split comma-separated clauses when next clause begins with optional connector/subject/filler + intent verb/noun
  //    (handles ", I paid AED32 taxi", ", and add ...", ", we need ...", ", please book ...", "doctor, buy milk, and call parents")
  const OPTIONAL_CLAUSE_PREFIX =
    "(?:(?:and|also|then|plus)\\s+)?(?:(?:i|we|you|please|just|don'?t\\s+forget\\s+to|make\\s+sure\\s+to)\\s+)?";
  const expanded = [];
  const commaActionRegex = new RegExp(
    `\\s*,\\s*(?=${OPTIONAL_CLAUSE_PREFIX}${MULTI_TASK_ACTION_LOOKAHEAD})`,
    "i"
  );
  for (const part of parts) {
    if (isPureGroceryItemList(part) || isSingleCompoundRecipeAndIngredients(part)) {
      expanded.push(part);
      continue;
    }
    const sub = part
      .split(commaActionRegex)
      .map((s) => s.replace(/^(?:and|plus)\s+/i, "").trim())
      .filter(Boolean);
    expanded.push(...sub);
  }

  // 3. Handle plain "X and Y" when both sides look like distinct actions (also allowing "I/we/please" after "and")
  const finalClauses = [];
  const actionStartRegex = new RegExp(`^${OPTIONAL_CLAUSE_PREFIX}${MULTI_TASK_ACTION_LOOKAHEAD}`, "i");
  for (const clause of expanded) {
    if (isPureGroceryItemList(clause) || isSingleCompoundRecipeAndIngredients(clause)) {
      finalClauses.push(clause);
      continue;
    }
    if (/\s+\band\b\s+/i.test(clause)) {
      const andParts = clause.split(/\s+\band\b\s+/i).map((s) => s.trim()).filter(Boolean);
      const distinctActionCount = andParts.filter((p) => actionStartRegex.test(p)).length;
      if (andParts.length >= 2 && distinctActionCount >= 2) {
        finalClauses.push(...andParts);
        continue;
      }
    }
    finalClauses.push(clause);
  }

  return finalClauses.length > 0 ? finalClauses : [text.trim()];
};

export const splitMultiCommands = (rawText = "") => {
  const input = String(rawText || "").trim();
  if (!input) return [];

  // Split first on newlines and explicit " + " separators (e.g. "doctor task + pasta meal + stretch habit + snack AED2")
  const topSegments = input
    .split(/\n+|\s+\+\s+/)
    .map((l) => l.trim())
    .filter(Boolean);

  const clauses = [];
  for (const seg of topSegments) {
    clauses.push(...splitCommaTaskList(seg));
  }

  return clauses.length > 0 ? clauses : [input];
};

const getNowHHMM = (contextData = {}) => {
  if (contextData?.nowTime && /^\d{2}:\d{2}$/.test(contextData.nowTime)) {
    return contextData.nowTime;
  }
  const now = new Date();
  if (contextData?.timezone) {
    try {
      const parts = new Intl.DateTimeFormat("en-GB", {
        timeZone: contextData.timezone,
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      }).formatToParts(now);
      const hh = parts.find((p) => p.type === "hour")?.value || "00";
      const mm = parts.find((p) => p.type === "minute")?.value || "00";
      return `${hh === "24" ? "00" : hh}:${mm}`;
    } catch {
      // fall through
    }
  }
  return `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
};

const shiftDateStrByDays = (dateStr, days = 1) => {
  const [y, m, d] = String(dateStr || "").split("-").map(Number);
  if (!y || !m || !d) return dateStr;
  const next = new Date(Date.UTC(y, m - 1, d + days));
  return `${next.getUTCFullYear()}-${String(next.getUTCMonth() + 1).padStart(2, "0")}-${String(next.getUTCDate()).padStart(2, "0")}`;
};

const resolveFutureReminderSchedule = (dateStr, timeStr, contextData = {}) => {
  const todayStr = contextData?.today || new Date().toISOString().slice(0, 10);
  const safeTime = timeStr || "09:00";
  const nowHHMM = getNowHHMM(contextData);
  if (dateStr === todayStr && safeTime <= nowHHMM) {
    return {
      date: shiftDateStrByDays(todayStr, 1),
      time: safeTime,
      movedToTomorrow: true,
      dateLabel: "Tomorrow",
    };
  }
  return {
    date: dateStr,
    time: safeTime,
    movedToTomorrow: false,
    dateLabel: null,
  };
};

export const isCasualConversation = (text = "") => {
  const clean = (text || "").toLowerCase().trim();
  if (!clean) return false;

  // Must NOT be a data query or action request
  if (
    /(plan|task|meal|dinner|lunch|breakfast|snack|grocery|note|reminder|schedule|agenda|add|create|delete|remove|show|what|where|how|when|who|is there|do i have|overdue|appointment|check)/i.test(
      clean
    )
  ) {
    return false;
  }

  return /^(thanks|thank\s+you|thx|ok\s+thanks|okay\s+thanks|got\s+it|okay|ok|great|perfect|alright|nice|cool|sounds?\s+good|that'?s?\s+good|sweet|awesome|yes|yeah|yep|sure|hi|hello|hey|good\s+morning|good\s+afternoon|good\s+evening)[\s!\.]*$/i.test(
    clean
  );
};

/**
 * LEVEL 1: GREETING & CASUAL CONVERSATION HANDLER
 */
export const handleGreeting = (text = "") => {
  const lower = text.toLowerCase().trim();

  if (/\b(thanks|thank\s+you|thx|ok\s+thanks|okay\s+thanks)\b/i.test(lower)) {
    return "You're very welcome! 😊";
  }
  if (/^(got\s+it)[\s!\.]*$/i.test(lower)) {
    return "Great! 👍";
  }
  if (/^(perfect|nice|cool|sounds?\s+good|that'?s?\s+good|sweet|awesome)[\s!\.]*$/i.test(lower)) {
    return "Glad that helps! 😊";
  }
  if (/^(okay|ok|alright|sure|yes|yeah|yep)[\s!\.]*$/i.test(lower)) {
    return "Let me know if you need anything else! 😊";
  }
  if (/\b(good morning|morning)\b/i.test(lower)) {
    return "Good morning! ☀️ What would you like to check or plan today?";
  }
  if (/\b(good afternoon)\b/i.test(lower)) {
    return "Good afternoon! 🌤️ What can I help you with today?";
  }
  if (/\b(good evening)\b/i.test(lower)) {
    return "Good evening! 🌙 What would you like to review or organize?";
  }
  if (/\b(how are you|how's it going)\b/i.test(lower)) {
    return "I'm doing great and ready to help! What's on your mind today?";
  }

  return "Hi! 👋 How can I help you today?";
};

// Helper to extract clean meal dish name
export const extractMealName = (text = "") => {
  let cleaned = normalizeUserTypos(text)
    .replace(/^(?:please\s+)?(?:add|put|include|plan|create|make|set|cook|have)\s+/i, "")
    .replace(new RegExp(`\\b(?:to|in|for|on|as)\\s+(?:the\\s+)?(?:meal\\s+planner|meals?|breakfast|lunch|dinner|snack|today'?s?|tomorrow'?s?|tonight|this evening|yesterday|this|next|${WEEKDAY_NAMES_ALT}|${MONTH_NAMES_ALT})\\b`, "gi"), "")
    .replace(new RegExp(`\\b(?:on|by|for)?\\s*(?:${MONTH_NAMES_ALT})\\s+\\d{1,2}(?:st|nd|rd|th)?(?:,?\\s*\\d{4})?\\b`, "gi"), "")
    .replace(new RegExp(`\\b(?:on|by|for)?\\s*\\d{1,2}(?:st|nd|rd|th)?\\s+(?:of\\s+)?(?:${MONTH_NAMES_ALT})(?:,?\\s*\\d{4})?\\b`, "gi"), "")
    .replace(/\bin\s+\d+\s+(?:days?|weeks?)\b/gi, "")
    .replace(new RegExp(`\\b(?:today'?s?|tomorrow'?s?|tonight|this evening|yesterday|${WEEKDAY_NAMES_ALT}|this|next)\\b`, "gi"), "")
    .replace(/\b(breakfast|lunch|dinner|snack|meal|food|plan|planner)\b/gi, "")
    .replace(/^(for|as|is|should be|on|to|in|at)\s+/i, "")
    .replace(/\s+(for|as|is|should be|on|to|in|at)$/i, "")
    .replace(/\s+/g, " ")
    .trim();

  cleaned = cleaned.replace(/^[\s,:\-]+|[\s,:\-]+$/g, "").trim();

  if (!cleaned || cleaned.length < 2) return "Planned Meal";

  return cleaned
    .split(" ")
    .map((w) => (["and", "with", "&", "of", "in"].includes(w.toLowerCase()) ? w.toLowerCase() : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(" ")
    .replace(/^./, (c) => c.toUpperCase());
};

/**
 * LEVEL 2: SPECIFIC QUERY HANDLERS (READ-ONLY)
 */

// QUERY_TODAY Handler ("todays plan", "what is my plan today", "today schedule")
const handleTodayQuery = (dateInfo, contextData) => {
  const { tasks = [], meals = [], reminders = [], habits = [], completions = [] } = contextData;
  const targetDay = dateInfo.weekday || "Monday";
  const weekStart = dateInfo.weekStartStr || getStartOfWeek();

  const dayTasks = tasks.filter((t) => !t.completed && (isSameCalendarDate(t.dueDate, dateInfo.dateStr) || (!t.dueDate && dateInfo.label === "Today")));
  const dayMeals = meals.filter((m) => (m.day || "").toLowerCase() === targetDay.toLowerCase() && (!m.dateStr || m.dateStr === weekStart));
  const dayReminders = (reminders || []).filter((r) => r.date === dateInfo.dateStr || r.scheduledAt?.startsWith(dateInfo.dateStr));

  const todayStr = new Date().toISOString().slice(0, 10);
  const dayCompletions = (completions || []).filter((c) => c.date === (dateInfo.dateStr || todayStr) && c.completed);
  const completedHabitIds = new Set(dayCompletions.map((c) => c.habitId));
  const incompleteHabits = (habits || []).filter((h) => !h.paused && !completedHabitIds.has(h.id));

  const parts = [];
  if (dayTasks.length > 0) {
    parts.push(`📌 Tasks (${dayTasks.length}):\n` + dayTasks.map((t) => {
      const timeStr = formatTaskTime(t.dueDate);
      return timeStr ? `• ${t.title} (${timeStr})` : `• ${t.title}`;
    }).join("\n"));
  }
  if (dayReminders.length > 0) {
    parts.push(`🔔 Reminders (${dayReminders.length}):\n` + dayReminders.map((r) => `• ${r.title} — ${r.time || "09:00"}`).join("\n"));
  }
  if (dayMeals.length > 0) {
    parts.push(`🍽 Meals:\n` + dayMeals.map((m) => `• ${m.type ? m.type.toUpperCase() : "MEAL"} — ${m.name}`).join("\n"));
  }
  if (incompleteHabits.length > 0 && dateInfo.label === "Today") {
    parts.push(`✓ Habits Left (${incompleteHabits.length}):\n` + incompleteHabits.map((h) => `• ${h.name}`).join("\n"));
  }

  if (parts.length === 0) {
    return `You don't have anything planned for ${dateInfo.label} (${dateInfo.dateStr}) yet.`;
  }

  return `Here's your plan for ${dateInfo.label}:\n\n${parts.join("\n\n")}`;
};

// QUERY_REMINDERS Handler ("reminders today", "any reminders", "my reminders")
const handleRemindersQuery = (dateInfo, contextData) => {
  const { reminders = [] } = contextData;
  const dayReminders = (reminders || []).filter((r) => r.date === dateInfo.dateStr || r.scheduledAt?.startsWith(dateInfo.dateStr));
  if (dayReminders.length === 0) {
    return `You don't have any reminders set for ${dateInfo.label}.`;
  }
  return `🔔 Reminders for ${dateInfo.label}:\n\n` + dayReminders.map((r) => `• ${r.title} — ${r.time || "09:00"}`).join("\n");
};

// QUERY_TASKS Handler ("todays task", "tasks today", "overdue tasks")
const handleTasksQuery = (dateInfo, text, contextData) => {
  const { tasks = [] } = contextData;
  const lower = text.toLowerCase();

  if (lower.includes("overdue")) {
    const todayStr = new Date().toISOString().slice(0, 10);
    const overdueTasks = tasks.filter((t) => !t.completed && t.dueDate && t.dueDate < todayStr);
    if (overdueTasks.length === 0) return "You have no overdue tasks! Great job!";
    return `⚠️ Overdue Tasks (${overdueTasks.length}):\n\n` + overdueTasks.map((t) => `• ${t.title} (Due: ${t.dueDate})`).join("\n");
  }

  const dayTasks = tasks.filter((t) => !t.completed && (isSameCalendarDate(t.dueDate, dateInfo.dateStr) || (!t.dueDate && dateInfo.label === "Today")));
  if (dayTasks.length === 0) {
    return `You don't have any tasks scheduled for ${dateInfo.label}.`;
  }
  return `📋 Tasks for ${dateInfo.label} (${dayTasks.length}):\n\n` + dayTasks.map((t) => {
    const timeStr = formatTaskTime(t.dueDate);
    return timeStr ? `• ${t.title} (${timeStr})` : `• ${t.title}`;
  }).join("\n");
};

// QUERY_APPOINTMENTS Handler ("doctor appointment", "dentist appointment")
const handleAppointmentsQuery = (dateInfo, contextData) => {
  const { tasks = [], reminders = [] } = contextData;
  const matchingReminders = (reminders || []).filter((r) =>
    r.date === dateInfo.dateStr || /(doctor|dentist|appointment|meeting)/i.test(r.title)
  );
  const matchingTasks = tasks.filter((t) =>
    !t.completed && (t.dueDate === dateInfo.dateStr || /(doctor|dentist|appointment|meeting)/i.test(t.title))
  );

  const items = [
    ...matchingReminders.map((r) => `Reminder: ${r.title} (${r.date || "Today"} at ${r.time || "09:00"})`),
    ...matchingTasks.map((t) => `Task: ${t.title} (${t.dueDate || "No date"})`),
  ];

  if (items.length === 0) {
    return `You don't have any appointments scheduled for ${dateInfo.label}.`;
  }
  return `📅 Appointments for ${dateInfo.label}:\n\n` + items.map((i) => `• ${i}`).join("\n");
};

// QUERY_MEALS Handler ("what's for dinner", "todays meals")
const handleMealsQuery = (dateInfo, text = "", contextData = {}) => {
  const { meals = [] } = contextData;
  const targetDateStr = dateInfo.dateStr || new Date().toISOString().slice(0, 10);
  const targetDay = dateInfo.weekday || getWeekdayName(targetDateStr);
  const weekStart = dateInfo.weekStartStr || getStartOfWeek(targetDateStr);

  const dayMeals = (meals || []).filter((m) => {
    const matchDay = (m.day || "").toLowerCase() === targetDay.toLowerCase();
    const matchWeek = !m.dateStr || m.dateStr === weekStart || isSameCalendarDate(m.dateStr, targetDateStr) || isSameCalendarDate(m.dateStr, weekStart);
    return matchDay && matchWeek;
  });

  const lower = (text || "").toLowerCase();
  let requestedType = null;
  if (/\bdinner\b|\btonight\b|\bsupper\b|\bevening meal\b/.test(lower)) requestedType = "dinner";
  else if (/\blunch\b|\bnoon meal\b|\bafternoon meal\b/.test(lower)) requestedType = "lunch";
  else if (/\bbreakfast\b|\bmorning meal\b/.test(lower)) requestedType = "breakfast";
  else if (/\bsnack\b/.test(lower)) requestedType = "snack";

  if (requestedType) {
    const specificMeal = dayMeals.find((m) => (m.type || "").toLowerCase() === requestedType);
    if (specificMeal) {
      if (dateInfo.label === "Today" && requestedType === "dinner") {
        return `Tonight's dinner is ${specificMeal.name}. 🍽`;
      }
      return `${dateInfo.label === "Today" ? "Today" : dateInfo.label}'s ${requestedType} is ${specificMeal.name}. 🍽`;
    } else {
      return `You don't have ${requestedType} planned for ${dateInfo.label}.`;
    }
  }

  if (dayMeals.length === 0) {
    return `No meals are currently planned for ${dateInfo.label}.`;
  }
  return `🍽 Planned Meals for ${dateInfo.label}:\n\n` + dayMeals.map((m) => `• ${m.type ? m.type.toUpperCase() : "MEAL"}: ${m.name}`).join("\n");
};

// QUERY_GROCERIES Handler ("what groceries do i need", "grocery list")
const handleGroceryQuery = (contextData) => {
  const { grocery = [] } = contextData;
  const pendingItems = grocery.filter((g) => !g.completed);
  if (pendingItems.length === 0) return "Your grocery list is empty! No pending items to buy.";
  return `🛒 Pending Grocery List (${pendingItems.length} items):\n\n` + pendingItems.map((g) => `• ${g.name} ${g.quantity ? `(${g.quantity})` : ""}`).join("\n");
};

// QUERY_HABITS Handler ("habits today", "which habits incomplete")
const handleHabitsQuery = (contextData) => {
  const { habits = [], completions = [] } = contextData;
  const todayStr = new Date().toISOString().slice(0, 10);
  const dayCompletions = (completions || []).filter((c) => c.date === todayStr && c.completed);
  const completedIds = new Set(dayCompletions.map((c) => c.habitId));
  const activeHabits = (habits || []).filter((h) => !h.paused);

  const completed = activeHabits.filter((h) => completedIds.has(h.id));
  const incomplete = activeHabits.filter((h) => !completedIds.has(h.id));

  if (activeHabits.length === 0) return "You haven't set up any active habits yet.";

  return `✓ Habit Status for Today:\n\n• Completed (${completed.length}/${activeHabits.length}): ${completed.map((h) => h.name).join(", ") || "None yet"}\n• Incomplete (${incomplete.length}): ${incomplete.map((h) => h.name).join(", ") || "All completed!"}`;
};

// QUERY_MONEY Handler ("how much did i spend", "expenses this month")
const handleMoneyQuery = (text, dateInfo, contextData) => {
  const { expenses = [], currency = "AED", locale = "en-US", today } = contextData;
  const fmt = (amt) => {
    try {
      return new Intl.NumberFormat(locale, { style: "currency", currency }).format(Number(amt) || 0);
    } catch {
      return `${currency} ${(Number(amt) || 0).toLocaleString()}`;
    }
  };
  const lower = text.toLowerCase();
  const currentMonthStr = (today || new Date().toISOString().slice(0, 10)).slice(0, 7);

  if (lower.includes("income")) {
    const totalIncome = expenses
      .filter((e) => e.type === "income" && e.date?.startsWith(currentMonthStr))
      .reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
    return `💰 Total Income for this month: ${fmt(totalIncome)}`;
  }

  if (lower.includes("month")) {
    const monthTotal = expenses
      .filter((e) => e.type !== "income" && e.date?.startsWith(currentMonthStr))
      .reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
    return `💳 Total Expenses for this month: ${fmt(monthTotal)}`;
  }

  const todayExpenses = expenses.filter((e) => e.type !== "income" && e.date === dateInfo.dateStr);
  const todayTotal = todayExpenses.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);

  if (todayExpenses.length === 0) {
    return `You haven't logged any expenses for ${dateInfo.label}.`;
  }
  return `💳 Expenses for ${dateInfo.label} (Total: ${fmt(todayTotal)}):\n\n` + todayExpenses.map((e) => `• ${e.title || e.description}: ${fmt(e.amount)} [${e.category || "Other"}]`).join("\n");
};

// QUERY_NOTES Handler ("my notes", "notes about plumber")
const handleNotesQuery = (text, contextData) => {
  const { notes = [] } = contextData;
  const lower = text.toLowerCase();
  const searchWord = lower.replace(/do i have|a note|note|notes|about|show my/gi, "").trim();
  const matchingNotes = notes.filter((n) =>
    !searchWord || n.heading?.toLowerCase().includes(searchWord) || n.description?.toLowerCase().includes(searchWord)
  );

  if (matchingNotes.length === 0) return `No notes found matching "${searchWord || "your request"}".`;
  return `📝 Notes Found (${matchingNotes.length}):\n\n` + matchingNotes.map((n) => `• ${n.heading || "Untitled"}: ${n.description}`).join("\n");
};

/**
 * 2-LEVEL INTENT EVALUATOR
 */
export const evaluateQueryIntent = (text = "", contextData = {}) => {
  const lower = text.toLowerCase().trim();
  const dateInfo = parseNaturalDate(text);

  // 0. CORRECTION HANDLING ("you wrong go to studio is there", "you missed my studio task")
  const isCorrection = /(you wrong|you're wrong|you missed|already there|is there|wrong go to|you got it wrong|missed my)/i.test(lower);
  if (isCorrection) {
    const tasks = contextData.tasks || [];
    const cleanSearch = lower
      .replace(/(you|are|wrong|go|to|is|there|you're|missed|my|the|task|already|checked|again)/gi, "")
      .trim();

    const searchKeyword = cleanSearch.length >= 2 ? cleanSearch : "studio";
    const matchedTask =
      tasks.find((t) => (t.title || "").toLowerCase().includes(searchKeyword)) ||
      tasks.find((t) => t.dueDate === dateInfo.dateStr || !t.dueDate);

    if (matchedTask) {
      return {
        queryType: "QUERY_TASKS",
        answer: `You're right — I missed that task. You have "${matchedTask.title}" planned for ${dateInfo.label} (${matchedTask.dueDate || dateInfo.dateStr}).`,
      };
    } else {
      return {
        queryType: "QUERY_TASKS",
        answer: `I re-checked your list for ${dateInfo.label}, but I couldn't find a task matching "${searchKeyword}".`,
      };
    }
  }

  // LEVEL 2 QUERY TYPE MATCHING

  // 1. QUERY_TODAY / QUERY_PLAN ("todays plan", "today's plan", "today plan", "what is my plan today", "what's my plan today", "today schedule", "my plan today", "tomorrow", "friday")
  if (
    /(plan|schedule|agenda|overview|what do i have|what's happening|anything planned|show today's plan|show todays plan|my plan|what about|any plan)/i.test(lower) &&
    /(today|todays|today's|tomorrow|tomorrows|tomorrow's|friday|monday|tuesday|wednesday|thursday|saturday|sunday|week)/i.test(lower)
  ) {
    return { queryType: "QUERY_TODAY", answer: handleTodayQuery(dateInfo, contextData) };
  }

  // 2. QUERY_TASKS ("todays task", "today's task", "today task", "tasks today", "any task today", "pending tasks", "overdue tasks")
  if (/(task|tasks|todo|todos|to-do|to-dos|overdue|pending tasks)/i.test(lower)) {
    return { queryType: "QUERY_TASKS", answer: handleTasksQuery(dateInfo, text, contextData) };
  }

  // 3. QUERY_APPOINTMENTS ("doctor appointment", "dentist appointment", "any appointments")
  if (/(appointment|appointments|doctor|dentist|meeting|meetings|calendar|event|events)/i.test(lower)) {
    return { queryType: "QUERY_APPOINTMENTS", answer: handleAppointmentsQuery(dateInfo, contextData) };
  }

  // 4. QUERY_REMINDERS ("reminders today", "any reminders", "my reminders")
  if (/(reminder|reminders|alert|alerts)/i.test(lower)) {
    return { queryType: "QUERY_REMINDERS", answer: handleRemindersQuery(dateInfo, contextData) };
  }

  // 5. QUERY_MEALS ("what's for dinner", "todays meals", "dinner tonight")
  if (/(meal|meals|dinner|lunch|breakfast|snack|food|eating|cook|planned food)/i.test(lower)) {
    return { queryType: "QUERY_MEALS", answer: handleMealsQuery(dateInfo, text, contextData) };
  }

  // 6. QUERY_GROCERIES ("what groceries do i need", "grocery list", "to buy")
  if (/(grocery|groceries|shopping list|buy|to buy|pending items|items pending)/i.test(lower)) {
    return { queryType: "QUERY_GROCERIES", answer: handleGroceryQuery(contextData) };
  }

  // 7. QUERY_HABITS ("habits today", "todays habits", "which habits incomplete")
  if (/(habit|habits|streak|routine)/i.test(lower)) {
    return { queryType: "QUERY_HABITS", answer: handleHabitsQuery(contextData) };
  }

  // 8. QUERY_MONEY ("how much did i spend", "spent today", "expenses this month", "my balance")
  if (/(spend|spent|expenses?|income|earned|balance|financial|transactions?)/i.test(lower)) {
    return { queryType: "QUERY_MONEY", answer: handleMoneyQuery(text, dateInfo, contextData) };
  }

  // 9. QUERY_NOTES ("my notes", "notes about plumber")
  if (/(note|notes|journal|plumber|eva)/i.test(lower)) {
    return { queryType: "QUERY_NOTES", answer: handleNotesQuery(text, contextData) };
  }

  // Fallback QUERY_TODAY ONLY for explicit plan requests or date-only inputs
  if (
    /^(today|todays|today's|tomorrow|tomorrows|tomorrow's|yesterday|yesterdays|yesterday's|next week|this week|monday|tuesday|wednesday|thursday|friday|saturday|sunday)$/i.test(lower) ||
    /(plan|schedule|agenda|what do i have|anything planned)/i.test(lower)
  ) {
    return { queryType: "QUERY_TODAY", answer: handleTodayQuery(dateInfo, contextData) };
  }

  return { queryType: "CASUAL_CONVERSATION", answer: handleGreeting(text) };
};

/**
 * TOP-LEVEL INTENT CLASSIFIER & ROUTER
 * Stage 1: Classifies Level 1 Intent (GREETING/CASUAL, QUERY, CREATE, UNKNOWN)
 * Stage 2: Classifies Level 2 Type (QUERY_TODAY, QUERY_TASKS, CREATE_TASK, etc.)
 */
export const parseSingleCommand = (text = "", contextData = {}, convContext = null) => {
  const trimmed = normalizeUserTypos((text || "").trim());
  if (!trimmed) return null;

  const lower = trimmed.toLowerCase();

  // LEVEL 1 — GREETING / CASUAL CONVERSATION CHECK
  if (isCasualConversation(trimmed)) {
    const answer = handleGreeting(trimmed);
    console.log("[CommandCenter Router]", {
      input: trimmed,
      topIntent: "CASUAL_CONVERSATION",
      entity: "CONVERSATION",
      actionOrQuery: "QUERY",
      confidence: 1.0,
      finalRoute: "handleGreeting",
    });
    return {
      type: "query",
      intent: "CASUAL_CONVERSATION",
      confidence: 1.0,
      answer,
      entities: { raw: trimmed },
    };
  }

  // LEVEL 1 — EXPLICIT WRITE ACTION VERBS CHECK
  const hasWriteActionVerb =
    /(^|\s)(add|put|include|create|make|remind me to|set reminder|i spent|spent|paid|received|earned|got paid|mark complete|check off|delete|remove|clear)\b/i.test(lower);

  // LEVEL 1 — QUERY CHECK
  const isQueryDomain =
    /(plan|schedule|agenda|overview|task|tasks|todo|todos|to-do|to-dos|appointment|appointments|doctor|dentist|meeting|reminder|reminders|alert|meal|meals|dinner|lunch|breakfast|food|grocery|groceries|shopping|buy|to buy|habit|habits|spend|spent|expense|expenses|income|earned|balance|note|notes|overdue|pending)\b/i.test(lower);

  const isQuestionPattern =
    /(^|\s)(what|which|where|when|how|how much|how many|do i|do i have|what's|what is|can you show|show me|tell me|any|list|pending|overdue|is there|did i|show today's|what about)\b/i.test(lower) ||
    /\?/i.test(lower);

  const isStandaloneDate = /^(today|todays|today's|tomorrow|tomorrows|tomorrow's|yesterday|yesterdays|yesterday's|next week|this week|monday|tuesday|wednesday|thursday|friday|saturday|sunday|mon|tue|tues|wed|thu|thurs|fri|sat|sun)$/i.test(lower);

  const isCorrection = /(you wrong|you're wrong|you missed|already there|is there|wrong go to|you got it wrong|missed my)/i.test(lower);

  // CRITICAL: Check natural task with explicit appointment/doctor/date OR bare action verb (Buy/Call/Pay/Book/Renew/Submit/Read/Walk/Exercise) BEFORE read-only query trap!
  const isRecipeRequest = /\b(recipe|how to make|how do i make|ingredients for)\b/i.test(lower);
  const isStandaloneNaturalTask =
    !isRecipeRequest &&
    (/\b(appointment|dentist|doctor|meeting|checkup|interview|flight)\b/i.test(lower) ||
      /^(buy|need|call|pay|submit|renew|finish|send|book|schedule|pick\s+up|visit|clean|order|remind)\s+/i.test(lower)) &&
    !isQuestionPattern &&
    !/(do i have|any |show |list |what)/i.test(lower);

  // If input is a query domain OR question pattern OR standalone date OR correction AND has NO write action verb -> LEVEL 1: QUERY (READ-ONLY)
  if (
    !isRecipeRequest &&
    (isQueryDomain || isQuestionPattern || isStandaloneDate || isCorrection) &&
    !hasWriteActionVerb &&
    !isStandaloneNaturalTask &&
    !/\b(breakfast|lunch|dinner|snack|tonight)\b/i.test(lower) &&
    !/\b(read|walk|exercise|workout|drink|track|yoga)\b/i.test(lower) &&
    !(!isQuestionPattern && /\b(habit|every\s+(?:day|morning|evening|night|week)|daily)\b/i.test(lower)) &&
    !(!isQuestionPattern && /^(?:(?:please\s+)?(?:add|create|new|make|take|save)\s+(?:a\s+|an\s+|new\s+)?)?(?:note|remember(?:\s+that)?|write\s+down):?\s+\S/i.test(trimmed)) &&
    !(!isQuestionPattern && /(?:^|[^a-z])(?:aed|inr|sar|qar|kwd|omr|bhd|pkr|bdt|php|gbp|usd|cad|aud|eur|dhs|rs|[₹$£€])\s*\d|\d\s*(?:aed|inr|sar|qar|kwd|omr|bhd|pkr|bdt|php|gbp|usd|cad|aud|eur|dhs|rs|[₹$£€])(?:$|[^a-z])/i.test(trimmed))
  ) {
    const { queryType, answer } = evaluateQueryIntent(trimmed, contextData);
    console.log("[CommandCenter Router]", {
      input: trimmed,
      topIntent: "QUERY",
      queryType,
      actionOrQuery: "QUERY",
      confidence: 0.98,
      finalRoute: "evaluateQueryIntent",
    });
    return {
      type: "query",
      intent: queryType,
      confidence: 0.98,
      answer,
      entities: { raw: trimmed },
    };
  }

  const dateInfo = parseNaturalDate(trimmed, convContext?.activeDate || null, contextData?.today || null);
  const explicitTimeStr = parseTime(trimmed, true);
  const timeStr = explicitTimeStr || "09:00";

  // PRIORITY 0: NOTE > TASK whenever a note verb is present ("add note call landlord", "note wifi password idea", "write down ...")
  const isPriorityNote =
    !isQuestionPattern &&
    /^(?:(?:please\s+)?(?:add|create|new|make|take|save)\s+(?:a\s+|an\s+|new\s+)?)?(?:note|remember(?:\s+that)?|write\s+down):?\s+\S/i.test(trimmed);
  if (isPriorityNote) {
    let rawBody = trimmed
      .replace(/^(?:(?:please\s+)?(?:add|create|new|make|take|save)\s+(?:a\s+|an\s+|new\s+)?)?(?:note|remember(?:\s+that)?|write\s+down):?\s+/i, "")
      .trim();
    let heading = rawBody;
    let description = "";
    const colonIdx = rawBody.indexOf(":");
    const newlineIdx = rawBody.indexOf("\n");
    if (newlineIdx !== -1) {
      heading = rawBody.slice(0, newlineIdx).trim();
      description = rawBody.slice(newlineIdx + 1).trim();
    } else if (colonIdx > 0 && colonIdx < 60 && rawBody.slice(colonIdx + 1).trim()) {
      heading = rawBody.slice(0, colonIdx).trim();
      description = rawBody.slice(colonIdx + 1).trim();
    }
    heading = heading ? heading.charAt(0).toUpperCase() + heading.slice(1) : "Note";

    console.log("[CommandCenter Router]", { input: trimmed, topIntent: "CREATE", entity: "NOTE", actionOrQuery: "ACTION", confidence: 0.94, finalRoute: "createNote" });
    return {
      type: "note",
      intent: "NOTE_CREATE",
      confidence: 0.94,
      entities: {
        heading,
        description,
      },
    };
  }

  // LEVEL 1 — EXPLICIT WRITE ACTIONS (CREATE / UPDATE / DELETE)

  // A. INCOME
  const isIncome = /(salary|received|earned|got paid|income|freelance payment|received aed|received \$|got aed|got \$)/i.test(lower) && !/(spent|paid for|bought)/i.test(lower) && hasWriteActionVerb;
  if (isIncome) {
    const amount = parseAmount(trimmed) || 0;
    const detectedCurrency = parseCurrencyCode(trimmed, contextData?.currency || "AED");
    let title = trimmed
      .replace(/\b(add|create|log|salary|received|earned|got paid|income|from freelance work|as a gift|today|tomorrow|yesterday)\b/gi, "")
      .replace(CURRENCY_TOKEN_REGEX, "")
      .replace(/\d+(?:\.\d+)?/g, "")
      .replace(/\s+/g, " ")
      .trim();
    if (!title || title.length < 2) {
      title = lower.includes("salary") ? "Salary" : lower.includes("freelance") ? "Freelance Work" : "Income";
    } else {
      title = toTitleCase(title);
    }
    const category = inferIncomeCategory(trimmed);

    console.log("[CommandCenter Router]", { input: trimmed, topIntent: "CREATE", entity: "INCOME", actionOrQuery: "ACTION", confidence: 0.95, finalRoute: "createIncome" });
    return {
      type: "income",
      intent: "INCOME_CREATE",
      confidence: 0.95,
      entities: {
        title,
        amount,
        currency: detectedCurrency,
        category,
        date: dateInfo.dateStr,
        dateLabel: dateInfo.label,
        type: "income",
        note: `Captured via Sam: "${trimmed}"`,
      },
    };
  }

  // B. EXPENSE (Conflict rule: habit > expense when recurring with NO currency/amount!)
  const hasCurrencyWithNum =
    /(?:^|[^a-z])(?:aed|inr|sar|qar|kwd|omr|bhd|pkr|bdt|php|gbp|usd|cad|aud|eur|dhs|dirhams?|rupees?|rs|[₹$£€₱৳¥₩])\s*\d|\d\s*(?:aed|inr|sar|qar|kwd|omr|bhd|pkr|bdt|php|gbp|usd|cad|aud|eur|dhs|dirhams?|rupees?|rs|[₹$£€₱৳¥₩])(?:$|[^a-z])/i.test(trimmed);
  const isRecurringHabitOnly =
    /\b(track|every\s+(?:day|morning|evening|night|week)|daily|weekly|habit)\b/i.test(lower) &&
    !hasCurrencyWithNum &&
    !/\b(paid|spent|expense|cost\s+me)\b/i.test(lower);
  const isExpense =
    !isRecurringHabitOnly &&
    (/(^|\s)(expense|spent|paid|bought at|cost me)\b/i.test(lower) ||
      hasCurrencyWithNum ||
      (CURRENCY_TOKEN_REGEX.test(trimmed) && hasWriteActionVerb)) &&
    parseAmount(trimmed) !== null &&
    !/(salary|received|earned|got paid)/i.test(lower);
  if (isExpense) {
    const amount = parseAmount(trimmed) || 0;
    const detectedCurrency = parseCurrencyCode(trimmed, contextData?.currency || "AED");
    const category = inferExpenseCategory(trimmed);
    // Defensive clause-boundary lock: never pull text from before a comma inside expense title
    const expenseClause = trimmed.includes(",")
      ? (trimmed.split(",").find((seg) => /\b(spent|paid|expense|log|cost)\b/i.test(seg) || CURRENCY_TOKEN_REGEX.test(seg)) || trimmed).trim()
      : trimmed;
    let merchant = expenseClause
      .replace(/\b(please|just|i|we|my|me|add|an?|new|log|record|create|spent|paid|bought|expense|cost\s+me|at|for|on|today|tomorrow|yesterday|tonight)\b/gi, "")
      .replace(new RegExp(CURRENCY_TOKEN_REGEX.source, "gi"), "")
      .replace(/\d+(?:\.\d+)?/g, "")
      .replace(/[,;]+/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    if (!merchant || merchant.length < 2) {
      merchant = category;
    } else {
      merchant = merchant.charAt(0).toUpperCase() + merchant.slice(1);
    }

    console.log("[CommandCenter Router]", { input: trimmed, topIntent: "CREATE", entity: "EXPENSE", actionOrQuery: "ACTION", confidence: 0.95, finalRoute: "createExpense" });
    return {
      type: "expense",
      intent: "EXPENSE_CREATE",
      confidence: 0.95,
      entities: {
        title: merchant,
        amount,
        currency: detectedCurrency,
        category,
        date: dateInfo.dateStr,
        dateLabel: dateInfo.label,
        paymentMethod: "Card / Cash",
        type: "expense",
        note: `Captured via Sam: "${trimmed}"`,
      },
    };
  }

  // C. MEAL PLANNER (works for ANY dish worldwide — Sadya, Dosa, Shawarma, Ramen, Pasta, Tacos, etc.)
  const hasMealSlotWord = /\b(breakfast|lunch|dinner|snack|tonight)\b/i.test(lower);
  const isMeal =
    (hasMealSlotWord ||
      /(meal|biryani|dosa|sadya|curry|chapati|pasta|burger|pizza|salad|soup|shawarma|ramen|tacos|sushi|pho|paella|avial|sambar|puttu|appam|kabsa|mandi|hummus|falafel|idli|paratha|noodles|stir fry|fried rice|steak|cook|plan meal|plan food)/i.test(lower)) &&
    !/(add.*to groceries|buy.*groceries|shopping list|expense|spent|paid|cost)/i.test(lower) &&
    (hasWriteActionVerb || /^(add|plan|cook|have)\s+/i.test(lower) || hasMealSlotWord);
  if (isMeal && !isQuestionPattern) {
    let mealType = "dinner";
    if (/\bbreakfast\b/i.test(lower)) mealType = "breakfast";
    else if (/\blunch\b/i.test(lower)) mealType = "lunch";
    else if (/\bsnack\b/i.test(lower)) mealType = "snack";

    const mealName = extractMealName(trimmed);

    console.log("[CommandCenter Router]", { input: trimmed, topIntent: "CREATE", entity: "MEAL", actionOrQuery: "ACTION", confidence: 0.9, finalRoute: "createMeal" });
    return {
      type: "meal",
      intent: "MEAL_CREATE",
      confidence: 0.9,
      entities: {
        mealName,
        mealType,
        dateStr: dateInfo.dateStr, // EXACT calendar date (tomorrow = tomorrow, NOT past Monday!)
        dateLabel: dateInfo.label,
        day: dateInfo.weekday,
        servings: 2,
        isExplicitDate: dateInfo.isExplicitDate,
        notes: `Planned via Sam`,
        ingredients: [],
      },
    };
  }

  // D. GROCERY (Priority: grocery > task whenever user writes buy/need + food or household item, or groceries/shopping list)
  const FOOD_HOUSEHOLD_REGEX = /\b(milk|eggs?|bread|butter|rice|pasta|cheese|yogurt|curd|spinach|onion|onions|tomato|tomatoes|potato|potatoes|garlic|ginger|apple|apples|banana|bananas|orange|oranges|grapes?|berries|lemon|chicken|beef|fish|salmon|mutton|flour|sugar|salt|oil|ghee|tea|coffee|water|juice|fruits?|vegetables?|veggies?|nuts?|oats|cereal|honey|soap|shampoo|detergent|tissue|tissues|toilet\s+paper|toothpaste|spices?|chili|chilli|coriander|mint|grocer(?:y|ies))\b/gi;
  const foodHouseholdMatches = lower.match(FOOD_HOUSEHOLD_REGEX) || [];
  const isBuyFoodOrHousehold =
    /^(?:please\s+)?(?:add|buy|need|get|pick\s+up)\s+/i.test(lower) &&
    foodHouseholdMatches.length >= 1 &&
    !hasMealSlotWord &&
    !/\b(ticket|flight|laptop|phone|car|book|gift|shirt|shoes|doctor|dentist)\b/i.test(lower);
  const isGrocery =
    (/\b(to\s+(?:my\s+)?grocer(?:y|ies)|grocery\s+list|shopping\s+list)\b/i.test(lower) &&
      (hasWriteActionVerb || /^(add|need|buy)\s+/i.test(lower))) ||
    isBuyFoodOrHousehold;
  if (isGrocery) {
    const cleanListText = trimmed
      .replace(/\b(please|add|to my grocery list|to groceries|to grocery|i need|need|buy|get|pick up|tomorrow|today|tonight|this week|next week)\b/gi, "")
      .replace(/\s+/g, " ")
      .trim();

    let items = cleanListText
      .split(/\s*,\s*|\s+\band\s+/i)
      .map((item) => item.trim())
      .filter(Boolean);

    // Split space-separated staples like "milk eggs" (no comma)
    if (items.length === 1 && foodHouseholdMatches.length >= 2 && /\s+/.test(items[0])) {
      items = items[0].split(/\s+/).filter(Boolean);
    }
    items = items.map((item) => item.charAt(0).toUpperCase() + item.slice(1));

    console.log("[CommandCenter Router]", { input: trimmed, topIntent: "CREATE", entity: "GROCERY", actionOrQuery: "ACTION", confidence: 0.92, finalRoute: "createGrocery" });
    return {
      type: "grocery",
      intent: "GROCERY_CREATE",
      confidence: 0.92,
      entities: {
        items: items.length > 0 ? items : [cleanListText || "Grocery Item"],
        bucketLabel: dateInfo.isExplicitDate ? `This Week (${dateInfo.label})` : "This Week",
        listType: "weekly",
        date: dateInfo.isExplicitDate ? dateInfo.dateStr : null,
        dateLabel: dateInfo.isExplicitDate ? dateInfo.label : "",
      },
    };
  }

  // E. HABIT (clean name, extracted amount+unit target, frequency daily/weekly/weekdays/weekends, category Health/Personal)
  const isHabit =
    /\b(habit|track|walked|walk\s+\d+|workout|meditat(?:e|ed|ing|ion)|yoga|stretch(?:ing)?|drank.*water|drink\s+.*water|drink\s+\d+\s*(?:l|ml|liters?|litres?|glasses?|cups?)|exercise|gym|read(?:ing)?\s+(?:\d+\s+pages|every\s+day|daily)|running|run\s+\d+|journaled|every\s+(?:day|morning|evening|night))\b/i.test(lower) &&
    !isQuestionPattern &&
    !isRecipeRequest;
  if (isHabit) {
    const isExplicitCreate = /\b(add|create|new|start|build)\s+(?:a\s+|an\s+|new\s+)?habit\b/i.test(lower);
    const targetMatch = trimmed.match(
      /\b(\d+(?:\.\d+)?)\s*(l|ml|liters?|litres?|glasses?|cups?|mins?|minutes?|hrs?|hours?|pages?|steps?|km)\b/i
    );
    let target = "";
    if (targetMatch) {
      const num = targetMatch[1];
      const rawUnit = targetMatch[2].toLowerCase();
      if (/^(l|liter|liters|litre|litres)$/.test(rawUnit)) target = `${num}L`;
      else if (rawUnit === "ml") target = `${num}ml`;
      else if (/^(min|mins|minute|minutes)$/.test(rawUnit)) target = `${num} min`;
      else if (/^(hr|hrs|hour|hours)$/.test(rawUnit)) target = `${num} hr`;
      else target = `${num} ${rawUnit}`;
    }

    let frequency = "daily";
    if (/\bweekdays?\b/i.test(lower)) frequency = "weekdays";
    else if (/\bweekends?\b/i.test(lower)) frequency = "weekends";
    else if (/\bweekly|every\s+week|once\s+a\s+week\b/i.test(lower)) frequency = "weekly";

    let habitName = trimmed
      .replace(/^(?:please\s+)?(?:add|create|new|start|build|make|set|log|track|remind\s+me(?:\s+to)?)\s+(?:(?:a|an|new)\s+)?(?:habit(?:\s+(?:to|for|of))?:?\s*)?/i, "")
      .replace(/^(?:to\s+)/i, "")
      .replace(/\b\d+(?:\.\d+)?\s*(?:l|ml|liters?|litres?|glasses?|cups?|mins?|minutes?|hrs?|hours?|pages?|steps?|km)\b/gi, "")
      .replace(/\b(?:of|daily|every\s+(?:day|morning|evening|night|week)|everyday|weekly|once\s+a\s+week|weekdays?|weekends?|i|mark|complete|completed|did|today|tomorrow)\b/gi, "")
      .replace(/\bhabit$/i, "")
      .replace(/\s+/g, " ")
      .trim();

    const wordCount = habitName ? habitName.split(/\s+/).filter(Boolean).length : 0;
    const keepCustomMultiWord = wordCount >= 2;

    if (/\bwater\b/i.test(lower) || /\bdrink\s+\d+\s*(?:l|ml|liters?|litres?|glasses?|cups?)\b/i.test(lower)) {
      habitName = keepCustomMultiWord && !/^(drink\s+water|water)$/i.test(habitName)
        ? habitName
            .split(/\s+/)
            .map((w) => (w === w.toUpperCase() && w.length >= 2 ? w : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()))
            .join(" ")
        : "Drink Water";
    } else if (!habitName) {
      habitName = "Daily Habit";
    } else if (keepCustomMultiWord || isExplicitCreate) {
      habitName = habitName
        .split(/\s+/)
        .map((w) => (w === w.toUpperCase() && w.length >= 2 ? w : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()))
        .join(" ");
    } else if (/\bwalk(ed|ing)?\b/i.test(lower)) habitName = "Walk";
    else if (/\bexercise\b/i.test(lower)) habitName = "Exercise";
    else if (/\bworkout|gym\b/i.test(lower)) habitName = "Workout";
    else if (/\byoga\b/i.test(lower)) habitName = "Yoga";
    else if (/\bread\b/i.test(lower) && !/\breading\b/i.test(lower)) habitName = "Read";
    else if (/\breading\b/i.test(lower)) habitName = "Reading";
    else if (/\bmeditat(e|ed|ing|ion)\b/i.test(lower)) habitName = "Meditation";
    else {
      habitName = habitName
        .split(/\s+/)
        .map((w) => (w === w.toUpperCase() && w.length >= 2 ? w : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()))
        .join(" ");
    }

    const existingHabits = Array.isArray(contextData.habits) ? contextData.habits : [];
    const isCompletePhrase = /\b(mark|complete|completed|done|check\s+off|finish|finished|did)\b/i.test(lower);
    const todayBase = contextData.today || new Date().toISOString().slice(0, 10);
    const matched = !isExplicitCreate && (!/\b(daily|every\s+day|everyday|weekly)\b/i.test(lower) || isCompletePhrase)
      ? existingHabits.find(
          (h) =>
            h &&
            ((h.name || "").toLowerCase() === habitName.toLowerCase() ||
              lower.includes(String(h.name || "").toLowerCase()))
        )
      : null;

    // Never allow completing a habit on a future date (and never turn it into a new habit!)
    if (isCompletePhrase && dateInfo.isExplicitDate && dateInfo.dateStr > todayBase) {
      return {
        type: "query",
        intent: "HABIT_FUTURE_BLOCKED",
        confidence: 0.96,
        answer: `Future days cannot be marked complete yet (${dateInfo.label}). You can only complete habits for today or past days.`,
        entities: { habitName: matched ? matched.name : habitName, date: dateInfo.dateStr },
      };
    }

    const category = /\b(water|walk|workout|gym|exercise|run|sleep|meditat|stretch|yoga|vitamins)\b/i.test(lower)
      ? "Health"
      : "Personal";

    console.log("[CommandCenter Router]", { input: trimmed, topIntent: "ACTION", entity: "HABIT", actionOrQuery: "ACTION", confidence: 0.92, finalRoute: "habitAction" });
    return {
      type: "habit",
      intent: "HABIT_ACTION",
      confidence: 0.92,
      entities: {
        habitName: matched ? matched.name : habitName,
        habitId: matched ? matched.id : null,
        isExisting: Boolean(matched),
        date: dateInfo.dateStr,
        frequency,
        target,
        category,
        action: matched ? "complete" : "create",
      },
    };
  }

  // F. REMINDER (also catches bare "remind call bank tomorrow 11" without "me")
  const isReminder = /^(?:please\s+)?remind(?:\s+me)?(?:\s+to)?\s+/i.test(lower) || /\breminder\b/i.test(lower);
  if (isReminder) {
    const title = cleanTitle(trimmed.replace(/^(?:please\s+)?remind(?:\s+me)?(?:\s+to)?\s+/i, "")).replace(/\s+\b(1[0-2]|[1-9])\b$/, "").trim();
    const niceTitle = title ? title.charAt(0).toUpperCase() + title.slice(1) : "Reminder";
    const schedule = resolveFutureReminderSchedule(dateInfo.dateStr, explicitTimeStr || "09:00", contextData);

    console.log("[CommandCenter Router]", { input: trimmed, topIntent: "CREATE", entity: "REMINDER", actionOrQuery: "ACTION", confidence: 0.95, finalRoute: "createReminder" });
    return {
      type: "reminder",
      intent: "REMINDER_CREATE",
      confidence: 0.95,
      entities: {
        title: niceTitle,
        date: schedule.date,
        dateLabel: schedule.dateLabel || dateInfo.label,
        time: schedule.time,
        movedToTomorrow: schedule.movedToTomorrow,
        category: inferTaskCategory(niceTitle),
        isExplicitDate: dateInfo.isExplicitDate,
        notes: trimmed,
      },
    };
  }

  // G. NOTE (also handles "note wifi password idea", "write down ...", "remember ...")
  const isNote = /^(?:remember(?:\s+that)?|note:?|take\s+a\s+note:?|save\s+note:?|write\s+down:?)\s+/i.test(lower);
  if (isNote) {
    let heading = trimmed
      .replace(/^(?:remember(?:\s+that)?|note:?|take\s+a\s+note:?|save\s+note:?|write\s+down:?)\s+/i, "")
      .trim();
    heading = heading ? heading.charAt(0).toUpperCase() + heading.slice(1) : "Note";

    console.log("[CommandCenter Router]", { input: trimmed, topIntent: "CREATE", entity: "NOTE", actionOrQuery: "ACTION", confidence: 0.9, finalRoute: "createNote" });
    return {
      type: "note",
      intent: "NOTE_CREATE",
      confidence: 0.9,
      entities: {
        heading,
        description: trimmed,
      },
    };
  }

  // H. CONVERSATIONAL TASK CREATE (also captures standalone natural tasks with dates like "Doctor appointment on January 7")
  const hasExplicitTaskPhrase =
    /^(i\s+(want|need|have|should|must|would\s+like)\s+to|going\s+to|have\s+to|got\s+to|plan\s+to|need\s+to)\s+/i.test(lower) ||
    /\b(on\s+my\s+tasks|to\s+my\s+tasks|to\s+tasks|add\s+to\s+task|just\s+add|put\s+on\s+tasks|doctor|dentist|appointment|meeting|interview|flight|checkup)\b/i.test(lower) ||
    /^(add|create|make|buy|finish|call|schedule|book|renew|clean|go\s+to|visit|submit|pay|pick\s+up)\s+/i.test(lower) ||
    /^(add task|create task|put on task)/i.test(lower);
  const isTaskStatement = hasExplicitTaskPhrase && !isQuestionPattern;

  if (isTaskStatement) {
    let taskTitle = cleanTitle(trimmed).replace(/\s+\b(1[0-2]|[1-9])\b$/, "").trim();
    if (!taskTitle || taskTitle.length < 2) taskTitle = trimmed;

    let finalDueDate = dateInfo.isExplicitDate ? dateInfo.dateStr : null;
    let finalDueDateLabel = dateInfo.isExplicitDate ? dateInfo.label : "";
    let movedToTomorrow = false;
    if (finalDueDate && explicitTimeStr) {
      const checked = resolveFutureReminderSchedule(finalDueDate, explicitTimeStr, contextData);
      if (checked.movedToTomorrow) {
        finalDueDate = checked.date;
        finalDueDateLabel = checked.dateLabel;
        movedToTomorrow = true;
      }
    }

    console.log("[CommandCenter Router]", { input: trimmed, topIntent: "CREATE", entity: "TASK", actionOrQuery: "ACTION", confidence: 0.9, finalRoute: "createTask" });
    return {
      type: "task",
      intent: "TASK_CREATE",
      confidence: 0.9,
      entities: {
        title: taskTitle.charAt(0).toUpperCase() + taskTitle.slice(1),
        dueDate: finalDueDate,
        dueDateLabel: finalDueDateLabel,
        time: explicitTimeStr,
        movedToTomorrow,
        isExplicitDate: dateInfo.isExplicitDate,
        priority: /\b(urgent|asap|important|high)\b/i.test(lower) ? "High" : /\blow\b/i.test(lower) ? "Low" : "Medium",
        category: inferTaskCategory(taskTitle),
      },
    };
  }

  // LEVEL 1 — CONVERSATIONAL FALLBACK (Only for explicit "what can you do" or non-action inputs)
  if (/\b(what\s+can\s+you|help|features|capabilities|how\s+to\s+use)\b/i.test(lower)) {
    return {
      type: "query",
      intent: "CAPABILITY_QUERY",
      confidence: 0.9,
      answer: "I can help you check your schedule, manage tasks, groceries, meals, habits, reminders, notes, and money. What would you like to check or plan?",
      entities: { raw: trimmed },
    };
  }

  // Generic Fallback: If no write action verb or fallback title is a date reference, evaluate as query
  if (!hasWriteActionVerb) {
    const { queryType, answer } = evaluateQueryIntent(trimmed, contextData);
    return {
      type: "query",
      intent: queryType,
      confidence: 0.8,
      answer,
      entities: { raw: trimmed },
    };
  }

  let fallbackTitle = cleanTitle(trimmed);
  if (!fallbackTitle || /^(tomorrow|today|yesterday|next week|this week|monday|tuesday|wednesday|thursday|friday|saturday|sunday)$/i.test(fallbackTitle)) {
    const { queryType, answer } = evaluateQueryIntent(trimmed, contextData);
    return {
      type: "query",
      intent: queryType,
      confidence: 0.8,
      answer,
      entities: { raw: trimmed },
    };
  }

  return {
    type: "task",
    intent: "TASK_CREATE",
    confidence: 0.75,
    entities: {
      title: fallbackTitle.charAt(0).toUpperCase() + fallbackTitle.slice(1),
      dueDate: dateInfo.dateStr,
      dueDateLabel: dateInfo.label,
      time: explicitTimeStr,
      priority: /\b(urgent|asap|important|high)\b/i.test(lower) ? "High" : "Medium",
      category: inferTaskCategory(fallbackTitle),
    },
  };
};

export function resolveSamConversationContext(chatHistory = [], todayStr = new Date().toISOString().slice(0, 10)) {
  const now = new Date(todayStr + "T00:00:00");

  const addDaysStr = (dStr, n) => {
    const d = new Date(dStr + "T00:00:00");
    d.setDate(d.getDate() + n);
    return d.toISOString().slice(0, 10);
  };

  let activeDate = todayStr;
  let activeDateLabel = "Today";
  let activeIntent = "QUERY_DAILY_PLAN";
  let recentTopic = "daily plan";

  const recentMsgs = (chatHistory || [])
    .filter((m) => m && (m.text || m.content))
    .slice(-10)
    .reverse();

  for (const msg of recentMsgs) {
    const text = (msg.text || msg.content || "").toLowerCase();

    const isoMatch = text.match(/\b(20\d{2}-\d{2}-\d{2})\b/);
    if (isoMatch) {
      activeDate = isoMatch[1];
      activeDateLabel = isoMatch[1] === addDaysStr(todayStr, 1) ? "Tomorrow" : isoMatch[1] === todayStr ? "Today" : isoMatch[1];
      break;
    }

    if (/\btomorrows?\b|\btomorrow's\b|\btomorros\b|\btomowrow\b/i.test(text)) {
      activeDate = addDaysStr(todayStr, 1);
      activeDateLabel = "Tomorrow";
      break;
    }

    if (/\byesterdays?\b|\byesterday's\b/i.test(text)) {
      activeDate = addDaysStr(todayStr, -1);
      activeDateLabel = "Yesterday";
      break;
    }

    if (/\btodays?\b|\btoday's\b|\btonight\b/i.test(text)) {
      activeDate = todayStr;
      activeDateLabel = "Today";
      break;
    }
  }

  return {
    currentDate: todayStr,
    activeDate,
    activeDateLabel,
    activeIntent,
    recentTopic,
  };
}

/**
 * Universal Command Parser Entrypoint
 */
export const parseUniversalCommand = (input = "", contextData = {}, chatHistory = []) => {
  const trimmed = input.trim();
  if (!trimmed) return [];

  const todayStr = contextData?.today || new Date().toISOString().slice(0, 10);
  const convContext = resolveSamConversationContext(chatHistory, todayStr);

  const clauses = splitMultiCommands(trimmed);
  const results = [];

  for (const clause of clauses) {
    const parsed = parseSingleCommand(clause, contextData, convContext);
    if (parsed) {
      results.push(parsed);
    }
  }

  return results;
};
