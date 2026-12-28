import React, { useState, useEffect, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Mic,
  MicOff,
  Send,
  MessageSquareText,
  Check,
  X,
  Plus,
  AlertCircle,
  Clock,
  DollarSign,
  Utensils,
  ShoppingCart,
  Activity,
  Bell,
  FileText,
  CheckSquare,
  HelpCircle,
  Trash2,
  Loader2,
} from "lucide-react";
import samAvatar from "../assets/sam-avatar.png";
import { useVoiceInput } from "../hooks/useVoiceInput";
import { processSamQuery } from "../services/samService";
import {
  getOrCreateConversation,
  fetchConversationMessages,
  saveMessage,
  clearSamChat,
} from "../services/samChatService";
import { addTaskFirestore, deleteTaskFirestore, toggleTaskFirestore } from "../redux/tasksSlice";
import { addExpenseFirestore, deleteExpenseFirestore, EXPENSE_CATEGORIES, INCOME_CATEGORIES, normalizeExpenseCategory } from "../redux/expensesSlice";
import { addItemFirestore, deleteItemFirestore } from "../redux/grocerySlice";
import { addMealFirestore, updateMealFirestore, deleteMealFirestore } from "../redux/mealsSlice";
import { addHabitFirestore, updateHabitFirestore, toggleHabitCompletion, deleteHabitFirestore } from "../redux/habitsSlice";
import { addNoteFirestore, deleteNoteFirestore } from "../redux/notesSlice";
import { createReminderRecord, addReminderRecord, addNotification, readReminders } from "../utils/notifications";
import { isSameCalendarDate, getWeekdayName, getStartOfWeek, toZonedIsoString } from "../utils/dateUtils";
import { renderSamText } from "../utils/renderMarkdown";
import { useLocale } from "../LocaleContext";
import { useAuth } from "../AuthContext";
import { getRecipeForDish } from "../services/recipeService";
import {
  getFallbackTasks,
  getFallbackGrocery,
  getFallbackNotes,
  getFallbackExpenses,
  getFallbackMeals,
  getFallbackHabits,
  getFallbackReminders,
} from "../services/mindoDataReader";

const MODULE_TAGS = {
  expense: { label: "Expense", icon: DollarSign, color: "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-800" },
  income: { label: "Income", icon: DollarSign, color: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800" },
  meal: { label: "Meal Plan", icon: Utensils, color: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-800" },
  grocery: { label: "Grocery", icon: ShoppingCart, color: "bg-teal-500/10 text-teal-600 dark:text-teal-400 border-teal-200 dark:border-teal-800" },
  habit: { label: "Habit", icon: Activity, color: "bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-200 dark:border-purple-800" },
  reminder: { label: "Reminder", icon: Bell, color: "bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-200 dark:border-sky-800" },
  note: { label: "Note", icon: FileText, color: "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-200 dark:border-indigo-800" },
  task: { label: "Task", icon: CheckSquare, color: "bg-[#703ceb]/10 text-[#703ceb] dark:text-[#a782f7] border-[#703ceb]/20 dark:border-[#703ceb]/30" },
  ambiguous: { label: "Clarification Needed", icon: HelpCircle, color: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-800" },
};

export default function UniversalCommandCenter({ compact = false, onSaveSuccess }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user: authUser } = useAuth();
  const { country, timezone, currency, locale, getToday, formatMoney } = useLocale();

  const tasks = useSelector((state) => state.tasks || []);
  const grocery = useSelector((state) => state.grocery || []);
  const habitsState = useSelector((state) => state.habits || {});
  const meals = useSelector((state) => state.meals || []);
  const expenses = useSelector((state) => state.expenses || []);
  const notes = useSelector((state) => state.notes || []);

  const [commandText, setCommandText] = useState("");
  const [parsedResults, setParsedResults] = useState([]);
  const [confirmationPromptText, setConfirmationPromptText] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isLoadingHistory, setIsLoadingHistory] = useState(true);
  const [statusMessage, setStatusMessage] = useState(null);
  const [quickOptions, setQuickOptions] = useState([]);
  const [pendingDraft, setPendingDraft] = useState(null);
  const [recipePreviews, setRecipePreviews] = useState({});
  const [recipeLoadingKey, setRecipeLoadingKey] = useState(null);
  const [expandedRecipeKey, setExpandedRecipeKey] = useState(null);
  const [chatHistory, setChatHistory] = useState([]);
  const [conversationId, setConversationId] = useState(null);
  const savingRef = useRef(false);

  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  // Load Sam Conversation & History on Mount
  useEffect(() => {
    let active = true;

    const loadSamHistory = async () => {
      setIsLoadingHistory(true);
      try {
        const conv = await getOrCreateConversation();
        if (!active) return;

        if (conv?.id) {
          setConversationId(conv.id);
          const msgs = await fetchConversationMessages(conv.id);
          if (!active) return;
          setChatHistory(msgs);
        }
      } catch (err) {
        console.error("Failed to load Sam chat history:", err);
      } finally {
        if (active) setIsLoadingHistory(false);
      }
    };

    loadSamHistory();

    return () => {
      active = false;
    };
  }, []);

  // Auto-scroll to bottom of chat when new messages arrive
  useEffect(() => {
    if (!compact && messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [chatHistory, parsedResults, statusMessage, isProcessing, compact]);

  // Voice Hook
  const {
    isListening,
    error: voiceError,
    toggleListening,
    stopListening,
    setError: setVoiceError,
  } = useVoiceInput({
    onTranscript: (text) => {
      setCommandText(text);
    },
  });

  const handleMicClick = () => {
    if (statusMessage) setStatusMessage(null);
    toggleListening();
  };

  // Duplicate & meal overwrite detectors for confirm card safety (ALL types: task, habit, grocery, expense, meal, note)
  const findSimilarExisting = (res) => {
    const e = res?.entities || {};
    const norm = (s) => String(s || "").trim().toLowerCase().replace(/\s+/g, " ");
    if (res.type === "task" && e.title) {
      const q = norm(e.title);
      const qDate = String(e.dueDate || "").slice(0, 10);
      const safeTasks = Array.isArray(tasks) ? tasks : [];
      const hit = safeTasks.find((t) => {
        if (!t || t.completed) return false;
        const tn = norm(t.title);
        const tDate = String(t.dueDate || "").slice(0, 10);
        const sameDateOrUndated = !qDate || !tDate || qDate === tDate;
        return sameDateOrUndated && (tn === q || (q.length >= 4 && (tn.includes(q) || q.includes(tn))));
      });
      return hit ? hit.title : null;
    }
    if (res.type === "habit" && e.action !== "complete" && (e.habitName || e.name)) {
      const q = norm(e.habitName || e.name);
      const qFreq = norm(e.frequency || "daily");
      const allH = Array.isArray(habitsState?.habits) ? habitsState.habits : [];
      const hit = allH.find((h) => {
        if (!h) return false;
        const hn = norm(h.name);
        const hFreq = norm(h.frequency || "daily");
        if (hn === q && hFreq === qFreq) return true;
        return (q.length >= 4 && (hn === q || hn.includes(q) || q.includes(hn))) || (q === "drink water" && hn.includes("water"));
      });
      return hit ? hit.name : null;
    }
    if (res.type === "grocery") {
      const list = Array.isArray(e.items) ? e.items : [e.name].filter(Boolean);
      const safeGrocery = Array.isArray(grocery) ? grocery : [];
      for (const rawItem of list) {
        const q = norm(rawItem);
        const hit = safeGrocery.find((g) => g && !g.completed && norm(g.name) === q);
        if (hit) return hit.name;
      }
      return null;
    }
    if (res.type === "expense" && e.title && e.amount !== undefined) {
      const q = norm(e.title);
      const safeExpenses = Array.isArray(expenses) ? expenses : [];
      const hit = safeExpenses.find(
        (x) =>
          x &&
          norm(x.description || x.title) === q &&
          Number(x.amount) === Number(e.amount) &&
          String(x.date || "").slice(0, 10) === String(e.date || getToday()).slice(0, 10)
      );
      return hit ? `${hit.description || hit.title} (${formatMoney(hit.amount, hit.currency || currency)})` : null;
    }
    if (res.type === "note" && (e.heading || e.title)) {
      const q = norm(e.heading || e.title);
      const safeNotes = Array.isArray(notes) ? notes : [];
      const hit = safeNotes.find((n) => n && norm(n.heading || n.title) === q);
      return hit ? hit.heading || hit.title : null;
    }
    if (res.type === "meal" && (e.mealName || e.name)) {
      const q = norm(e.mealName || e.name);
      const qDate = String(e.dateStr || "").slice(0, 10);
      const qType = norm(e.mealType || e.type || "dinner");
      const safeMeals = Array.isArray(meals) ? meals : [];
      const hit = safeMeals.find(
        (m) =>
          m &&
          norm(m.name) === q &&
          norm(m.type) === qType &&
          (!qDate || String(m.dateStr || "").slice(0, 10) === qDate)
      );
      return hit ? `${hit.name} (${hit.day} ${hit.type})` : null;
    }
    return null;
  };

  const findExistingMealSlot = (entities = {}) => {
    const dateVal = entities.dateStr || entities.date || getToday();
    const targetDay = entities.day || getWeekdayName(dateVal);
    const targetType = (entities.mealType || entities.type || "dinner").toLowerCase();
    const weekStart = getStartOfWeek(dateVal);
    return (meals || []).find(
      (m) =>
        (m.day || "").toLowerCase() === targetDay.toLowerCase() &&
        (m.type || "").toLowerCase() === targetType &&
        (!m.dateStr || m.dateStr === weekStart || isSameCalendarDate(m.dateStr, dateVal) || isSameCalendarDate(m.dateStr, weekStart))
    );
  };

  const updateActionEntity = (index, patch) => {
    setParsedResults((prev) =>
      prev.map((item, idx) =>
        idx === index ? { ...item, entities: { ...(item.entities || {}), ...patch } } : item
      )
    );
  };

  const updateActionMeta = (index, patch) => {
    setParsedResults((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, ...patch } : item))
    );
  };

  const handleParseText = async (rawText) => {
    const raw = (rawText || commandText).trim();
    if (!raw || isProcessing || isSaving) return;

    if (isListening) stopListening();

    const nowTime = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    const userMsg = { id: `u-${Date.now()}`, role: "user", text: raw, time: nowTime };

    setChatHistory((prev) => [...prev, userMsg]);
    setCommandText("");
    setStatusMessage(null);
    setQuickOptions([]);
    setIsProcessing(true);

    // Save user message to Supabase / LocalStorage
    saveMessage({
      conversationId,
      role: "user",
      content: raw,
    }).then((saved) => {
      if (saved?.id) {
        setChatHistory((prev) =>
          prev.map((msg) => (msg.id === userMsg.id ? { ...msg, id: saved.id } : msg))
        );
      }
    });

    try {
      const result = await processSamQuery({
        message: raw,
        chatHistory: [...chatHistory, userMsg],
        pendingDraft,
        contextData: {
          tasks: getFallbackTasks(tasks),
          grocery: getFallbackGrocery(grocery),
          habits: getFallbackHabits(habitsState),
          meals: getFallbackMeals(meals),
          expenses: getFallbackExpenses(expenses),
          notes: getFallbackNotes(notes),
          reminders: getFallbackReminders(readReminders()),
          country,
          timezone,
          currency,
          locale,
          today: getToday(),
          nowTime: (() => {
            try {
              const parts = new Intl.DateTimeFormat("en-GB", {
                timeZone: timezone || undefined,
                hour: "2-digit",
                minute: "2-digit",
                hour12: false,
              }).formatToParts(new Date());
              const hh = parts.find((p) => p.type === "hour")?.value || "00";
              const mm = parts.find((p) => p.type === "minute")?.value || "00";
              return `${hh === "24" ? "00" : hh}:${mm}`;
            } catch {
              const d = new Date();
              return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
            }
          })(),
          userId: authUser?.id || null,
        },
      });

      if (!result) {
        setIsProcessing(false);
        return;
      }

      const assistantTime = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
      const assistantText = result.replyText || "Done!";

      const assistantMsg = {
        id: `a-${Date.now()}`,
        role: "assistant",
        text: assistantText,
        time: assistantTime,
        recipe: result.recipe || null,
      };

      setChatHistory((prev) => [...prev, assistantMsg]);

      // Save assistant response to Supabase / LocalStorage
      saveMessage({
        conversationId,
        role: "assistant",
        content: assistantText,
        intentType: result.intentType,
        actions: result.actions || [],
      }).then((saved) => {
        if (saved?.id) {
          setChatHistory((prev) =>
            prev.map((msg) => (msg.id === assistantMsg.id ? { ...msg, id: saved.id } : msg))
          );
        }
      });

      if (result.pendingDraft) {
        setPendingDraft(result.pendingDraft);
      } else {
        setPendingDraft(null);
      }

      if (Array.isArray(result.quickOptions) && result.quickOptions.length > 0) {
        setQuickOptions(result.quickOptions);
        setTimeout(() => inputRef.current?.focus(), 60);
      } else {
        setQuickOptions([]);
      }

      if (result.actions && result.actions.length > 0) {
        const formattedActions = result.actions.map((act) => {
          let moduleType = "task";
          const t = (act.type || "").toLowerCase();
          if (t.includes("expense") || t.includes("income")) moduleType = "expense";
          else if (t.includes("meal")) moduleType = "meal";
          else if (t.includes("grocery")) moduleType = "grocery";
          else if (t.includes("habit")) moduleType = "habit";
          else if (t.includes("note")) moduleType = "note";
          else if (t.includes("reminder")) moduleType = "reminder";

          return {
            type: moduleType,
            actionType: act.type,
            entities: act.entities || {},
            rawAction: act,
            overwriteChoice: "ask",
            allowDuplicate: false,
          };
        });

        setParsedResults(formattedActions);
        setConfirmationPromptText(result.confirmationPrompt || null);

        // Automatically fetch & cache AI recipe previews for any meal action
        formattedActions.forEach((act) => {
          if (act.type === "meal") {
            const dish = (act.entities?.mealName || act.entities?.name || "").trim();
            if (dish) {
              const key = dish.toLowerCase();
              setRecipeLoadingKey(key);
              getRecipeForDish(dish, act.entities?.servings || 2, { userId: authUser?.id || null })
                .then((rec) => {
                  if (rec) {
                    setRecipePreviews((prev) => ({ ...prev, [key]: rec }));
                    setExpandedRecipeKey(key);
                  }
                })
                .finally(() => {
                  setRecipeLoadingKey((curr) => (curr === key ? null : curr));
                });
            }
          }
        });
      } else {
        setParsedResults([]);
        setConfirmationPromptText(null);
      }
    } catch (err) {
      console.error("Error processing Sam query:", err);
      const errorText = "Sorry, I couldn't process that right now. Please try again.";
      const errorMsg = {
        id: `a-${Date.now()}`,
        role: "assistant",
        text: errorText,
        time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };
      setChatHistory((prev) => [...prev, errorMsg]);
      saveMessage({
        conversationId,
        role: "assistant",
        content: errorText,
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleFormSubmit = (e) => {
    if (e) e.preventDefault();
    handleParseText(commandText);
  };

  const handleResolveAmbiguity = (ambiguousIndex, selectedOption) => {
    setParsedResults((prev) => {
      const copy = [...prev];
      copy[ambiguousIndex] = selectedOption;
      return copy;
    });
  };

  const handleAddRecipeIngredientsToGrocery = async (recipe) => {
    if (!recipe || !Array.isArray(recipe.ingredients) || recipe.ingredients.length === 0) return;
    let added = 0;
    for (const ing of recipe.ingredients) {
      if (!ing?.name) continue;
      const qtyStr = [ing.quantity, ing.unit].filter(Boolean).join(" ").trim();
      await dispatch(
        addItemFirestore({
          name: ing.name,
          quantity: qtyStr,
          bucketLabel: "This Week",
          listType: "weekly",
          completed: false,
        })
      );
      added++;
    }
    setChatHistory((prev) => [
      ...prev,
      {
        id: `a-${Date.now()}`,
        role: "assistant",
        text: `Added ${added} ingredient${added === 1 ? "" : "s"} for ${recipe.dishName} to your Grocery list.`,
        time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      },
    ]);
  };

  const handleClearChat = async () => {
    await clearSamChat(conversationId);
    setChatHistory([]);
    setParsedResults([]);
    setConfirmationPromptText(null);
    setStatusMessage(null);
    setPendingDraft(null);
    setQuickOptions([]);
  };

  const handleSaveAll = async () => {
    if (!parsedResults.length || isSaving || isProcessing || savingRef.current) return;

    savingRef.current = true;
    setIsSaving(true);
    setStatusMessage(null);

    let savedCount = 0;
    const summaryParts = [];
    const failedParts = [];
    const skippedParts = [];

    try {
      for (const item of parsedResults) {
        if (item.type === "ambiguous") continue;

        const { actionType, entities } = item;

        // Meal overwrite protection — never silently overwrite an existing slot
        if (actionType === "CREATE_MEAL" || actionType === "UPDATE_MEAL") {
          const existingMeal = findExistingMealSlot(entities);
          if (existingMeal && item.overwriteChoice === "keep") {
            skippedParts.push(`Kept existing "${existingMeal.name}"`);
            continue;
          }
          if (existingMeal && item.overwriteChoice !== "replace") {
            failedParts.push(`Choose Replace or Keep existing for "${existingMeal.name}"`);
            continue;
          }
        }

        try {
        switch (actionType) {
          case "DELETE_TASK": {
            const match = entities.targetId
              ? tasks.find((t) => t.id === entities.targetId)
              : entities.title
              ? tasks.find((t) => (t.title || "").toLowerCase().includes(entities.title.toLowerCase()))
              : null;
            if (!match) {
              failedParts.push(`Task "${entities.title || "item"}" not found`);
              break;
            }
            await dispatch(deleteTaskFirestore(match.id));
            summaryParts.push(`Deleted Task "${match.title}"`);
            savedCount++;
            break;
          }

          case "COMPLETE_TASK": {
            const match = tasks.find((t) => (t.title || "").toLowerCase().includes((entities.title || "").toLowerCase()));
            if (!match) {
              failedParts.push(`Task "${entities.title || "item"}" not found`);
              break;
            }
            await dispatch(toggleTaskFirestore(match));
            summaryParts.push(`Completed Task "${match.title}"`);
            savedCount++;
            break;
          }

          case "DELETE_GROCERY": {
            const match = entities.targetId
              ? grocery.find((g) => g.id === entities.targetId)
              : entities.name
              ? grocery.find((g) => (g.name || "").toLowerCase().includes(entities.name.toLowerCase()))
              : null;
            if (!match) {
              failedParts.push(`Grocery "${entities.name || "item"}" not found`);
              break;
            }
            await dispatch(deleteItemFirestore(match.id));
            summaryParts.push(`Removed Grocery "${match.name}"`);
            savedCount++;
            break;
          }

          case "CREATE_EXPENSE": {
            await dispatch(
              addExpenseFirestore({
                type: entities.expenseType || entities.type || "expense",
                description: entities.title || "Transaction",
                title: entities.title || "Transaction",
                amount: Number(entities.amount) || 0,
                currency: entities.currency || currency,
                category: entities.category || "Other",
                date: entities.date || getToday(),
                paymentMethod: entities.paymentMethod || "Card / Cash",
                note: entities.description || entities.note || "",
              })
            );
            summaryParts.push(`${entities.type === "income" ? "Income" : "Expense"} "${entities.title || "Transaction"}" (${formatMoney(entities.amount || 0, entities.currency || currency)})`);
            savedCount++;
            break;
          }

          case "CREATE_MEAL":
          case "UPDATE_MEAL": {
            const dateVal = entities.dateStr || entities.date || getToday();
            const targetDay = entities.day || getWeekdayName(dateVal);
            const targetType = (entities.mealType || entities.type || "dinner").toLowerCase();
            const weekStart = getStartOfWeek(dateVal);

            const existingMeal = findExistingMealSlot(entities);
            const dishKey = String(entities.mealName || entities.name || "").trim().toLowerCase();
            const cachedRecipe = recipePreviews[dishKey];

            const payload = {
              name: entities.mealName || entities.name || "Meal",
              type: targetType,
              day: targetDay,
              dateStr: dateVal, // EXACT calendar date (tomorrow = tomorrow, NOT past Monday!)
              notes:
                entities.notes ||
                (cachedRecipe
                  ? `${cachedRecipe.cuisine} · Prep ${cachedRecipe.prepTime} · Cook ${cachedRecipe.cookTime} · ~${cachedRecipe.caloriesApprox} kcal`
                  : ""),
              ingredients:
                entities.ingredients && entities.ingredients.length > 0
                  ? entities.ingredients
                  : cachedRecipe?.ingredients || [],
            };

            if (existingMeal) {
              await dispatch(updateMealFirestore({ ...payload, id: existingMeal.id }));
              summaryParts.push(`Updated ${targetDay} ${targetType} from "${existingMeal.name}" to "${payload.name}"`);
            } else {
              await dispatch(addMealFirestore(payload));
              summaryParts.push(`Meal "${payload.name}" for ${targetDay}`);
            }
            savedCount++;
            break;
          }

          case "CREATE_GROCERY": {
            const list = Array.isArray(entities.items) ? entities.items : [entities.name || entities.title || "Grocery Item"];
            for (const name of list) {
              await dispatch(
                addItemFirestore({
                  name,
                  quantity: entities.quantity || "",
                  bucketLabel: entities.bucketLabel || "This Week",
                  listType: entities.listType || "weekly",
                  completed: false,
                })
              );
            }
            summaryParts.push(`${list.length} Grocery item${list.length > 1 ? "s" : ""}`);
            savedCount++;
            break;
          }

          case "CREATE_HABIT": {
            const cleanName = String(entities.habitName || entities.name || "Daily Habit").trim();
            const cleanFreq = String(entities.frequency || "daily");
            const cleanTarget = String(entities.target || "").trim();
            const habitList = Array.isArray(habitsState?.habits) ? habitsState.habits : [];

            if (entities.action === "complete" && entities.habitId) {
              await dispatch(
                toggleHabitCompletion({
                  habitId: entities.habitId,
                  date: entities.date || getToday(),
                })
              );
              summaryParts.push(`Completed habit "${cleanName}"`);
            } else {
              const exactExisting = habitList.find(
                (h) => h && String(h.name || "").trim().toLowerCase() === cleanName.toLowerCase()
              );
              if (exactExisting && !item.allowDuplicate) {
                await dispatch(
                  updateHabitFirestore({
                    ...exactExisting,
                    frequency: cleanFreq,
                    target: cleanTarget || exactExisting.target || "",
                  })
                );
                summaryParts.push(
                  `Updated habit "${exactExisting.name}"${cleanTarget ? ` · ${cleanTarget}` : ""} (${cleanFreq})`
                );
              } else {
                await dispatch(
                  addHabitFirestore({
                    name: cleanName,
                    icon: entities.icon || (cleanName.toLowerCase().includes("water") ? "💧" : "🎯"),
                    frequency: cleanFreq,
                    customDays:
                      cleanFreq === "weekdays"
                        ? ["Mon", "Tue", "Wed", "Thu", "Fri"]
                        : cleanFreq === "weekends"
                        ? ["Sat", "Sun"]
                        : ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
                    target: cleanTarget,
                    reminderTime: "",
                    paused: false,
                    allowDuplicate: Boolean(item.allowDuplicate),
                  })
                );
                summaryParts.push(
                  `${item.allowDuplicate ? "Added new habit" : "Habit"} "${cleanName}"${cleanTarget ? ` · ${cleanTarget}` : ""} (${cleanFreq})`
                );
              }
            }
            savedCount++;
            break;
          }

          case "TOGGLE_HABIT": {
            if (entities.habitId) {
              await dispatch(
                toggleHabitCompletion({
                  habitId: entities.habitId,
                  date: entities.date || new Date().toISOString().slice(0, 10),
                })
              );
              summaryParts.push(`Updated habit completion`);
              savedCount++;
            }
            break;
          }

          case "CREATE_REMINDER": {
            const record = createReminderRecord({
              title: entities.title || "Reminder",
              date: entities.date || getToday(),
              time: entities.time || "09:00",
              notes: entities.notes || entities.title,
              repeat: "Never",
              relatedType: "reminder",
              route: "/tasks",
            });
            addReminderRecord(record);
            addNotification({
              title: "Reminder saved",
              message: `${record.title} for ${record.date} at ${record.time}`,
              type: "reminder",
              relatedItemType: "reminder",
              relatedItemId: record.id,
              scheduledAt: record.scheduledAt,
              route: "/tasks",
            });
            summaryParts.push(`Reminder (${entities.title})`);
            savedCount++;
            break;
          }

          case "CREATE_NOTE": {
            await dispatch(
              addNoteFirestore({
                heading: entities.heading || entities.title || "Note",
                description: entities.description || "",
                attachments: [],
              })
            );
            summaryParts.push(`Note (${entities.heading || entities.title})`);
            savedCount++;
            break;
          }

          case "CREATE_TASK":
          default: {
            const rawDue = entities.dueDate || null;
            // Convert wall-clock date + time strictly in user's selected timezone to UTC ISO
            // so 18:00 in Asia/Dubai or Asia/Kolkata always saves & displays as 6:00 PM local!
            const dueDateVal =
              rawDue && entities.time && /^\d{4}-\d{2}-\d{2}$/.test(rawDue)
                ? toZonedIsoString(rawDue, entities.time, timezone)
                : rawDue;
            await dispatch(
              addTaskFirestore({
                title: entities.title || "Task",
                note: entities.description || "",
                dueDate: dueDateVal,
                hasTime: Boolean(entities.time),
                priority: entities.priority || "Medium",
                category: entities.category || "Personal",
                repeat: "Never",
                completed: false,
              })
            );
            summaryParts.push(`Task "${entities.title || "Task"}"`);
            savedCount++;
            break;
          }
        }
        } catch (itemErr) {
          console.error(`Sam action ${actionType} failed:`, itemErr);
          failedParts.push(itemErr?.message || `Failed to run ${actionType}`);
        }
      }

      if (savedCount === 0 && skippedParts.length > 0 && failedParts.length === 0) {
        const keepMsg = `${skippedParts.join("; ")}. No changes made.`;
        setChatHistory((prev) => [
          ...prev,
          { id: `a-${Date.now()}`, role: "assistant", text: keepMsg, time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) },
        ]);
        setParsedResults([]);
        setConfirmationPromptText(null);
        return;
      }

      if (savedCount === 0) {
        const errorText = failedParts.length
          ? `Could not save: ${failedParts.join("; ")}. Please review and retry.`
          : "No changes were saved because no matching items were found.";
        setStatusMessage({ type: "error", text: errorText });
        return;
      }

      // Single confirmation message in chat (no duplicate green banner + toast)
      const successText = failedParts.length
        ? `Saved: ${summaryParts.join(", ")}. Some failed: ${failedParts.join("; ")}.`
        : skippedParts.length
        ? `Saved: ${summaryParts.join(", ")}. ${skippedParts.join("; ")}.`
        : `Saved to Minddo: ${summaryParts.join(", ")}.`;

      const nowTime = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
      const confirmMsg = { id: `a-${Date.now()}`, role: "assistant", text: successText, time: nowTime };
      setChatHistory((prev) => [...prev, confirmMsg]);
      saveMessage({
        conversationId,
        role: "assistant",
        content: successText,
      });

      setCommandText("");
      setParsedResults([]);
      setConfirmationPromptText(null);
      if (onSaveSuccess) onSaveSuccess();
    } catch (err) {
      console.error("Universal save failed:", err);
      setStatusMessage({ type: "error", text: "Failed to save item. Please tap Confirm to retry." });
    } finally {
      savingRef.current = false;
      setIsSaving(false);
    }
  };

  // -------------------------------------------------------------
  // Render Compact Dashboard Bar View
  // -------------------------------------------------------------
  if (compact) {
    return (
      <div className="w-full">
        <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl border border-slate-200/80 bg-white/90 p-3 sm:p-4 shadow-sm backdrop-blur-xl dark:border-slate-800/80 dark:bg-[#121214]/90">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-full overflow-hidden bg-[#703ceb] shadow-xs shrink-0">
                <img src={samAvatar} alt="Sam" className="h-full w-full object-cover" />
              </div>
              <div>
                <h2 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">Sam</h2>
                <p className="text-[10px] text-slate-500 dark:text-slate-400">Smart Action Manager</p>
              </div>
            </div>

            <a
              href="/sam"
              className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1"
            >
              Open Sam &rarr;
            </a>
          </div>

          <form onSubmit={handleFormSubmit} className="relative flex items-center gap-2">
            <input
              ref={inputRef}
              type="text"
              value={commandText}
              onChange={(e) => setCommandText(e.target.value)}
              placeholder="Message Sam..."
              className="w-full rounded-2xl border border-slate-200/90 bg-slate-50/90 px-3.5 py-2.5 pr-20 text-xs sm:text-sm font-medium text-slate-800 placeholder-slate-400 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-800 dark:bg-[#18181b]/90 dark:text-slate-100 dark:placeholder-slate-500"
            />
            <div className="absolute right-1.5 flex items-center gap-1">
              <button
                type="button"
                onClick={handleMicClick}
                title={isListening ? "Stop listening" : "Voice input"}
                className={`flex h-8 w-8 items-center justify-center rounded-xl transition ${
                  isListening
                    ? "bg-rose-600 text-white animate-pulse"
                    : "bg-slate-200/70 text-slate-600 hover:bg-slate-300 dark:bg-slate-800 dark:text-slate-300"
                }`}
              >
                {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
              </button>
              <button
                type="submit"
                disabled={!commandText.trim() || isProcessing}
                className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-600 text-white transition hover:bg-indigo-700 disabled:opacity-40"
              >
                {isProcessing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------
  // Dedicated ChatGPT-Inspired Chat Page View for Sam
  // -------------------------------------------------------------
  return (
    <div className="flex flex-col h-[100dvh] lg:h-full min-h-0 w-full overflow-hidden bg-slate-50/50 dark:bg-[#0a0a0c]">
      {/* Top Header Bar - Fixed at top */}
      <div className="shrink-0 flex items-center justify-between border-b border-slate-200/80 bg-white/95 px-3 sm:px-4 py-2 sm:py-2.5 pt-[max(0.6rem,env(safe-area-inset-top,0.6rem))] backdrop-blur-md dark:border-slate-800/80 dark:bg-[#121214]/95 z-10">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <button
            type="button"
            onClick={() => (window.history.length > 1 ? navigate(-1) : navigate("/dashboard"))}
            className="lg:hidden flex h-10 w-10 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800/80 shrink-0 cursor-pointer"
            aria-label="Back"
            title="Back"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full overflow-hidden bg-[#703ceb] shadow-sm shrink-0">
            <img src={samAvatar} alt="Sam" className="h-full w-full object-cover" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h1 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white leading-none">Sam</h1>
              <span className="flex h-2 w-2 rounded-full bg-emerald-500" title="Online" />
            </div>
            <p className="text-[10px] sm:text-[11px] font-semibold text-slate-500 dark:text-slate-400 mt-0.5 truncate">
              Smart Action Manager
            </p>
          </div>
        </div>

        {chatHistory.length > 0 && (
          <button
            type="button"
            onClick={handleClearChat}
            className="flex items-center gap-1.5 rounded-xl border border-slate-200 px-2.5 sm:px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-rose-600 dark:border-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-rose-400 cursor-pointer shrink-0"
            title="Clear Chat"
          >
            <Trash2 className="h-3.5 w-3.5 text-rose-500" />
            <span className="text-xs">Clear Chat</span>
          </button>
        )}
      </div>

      {/* Main Chat Scrollable Messages Container */}
      <div className="flex-1 min-h-0 overflow-y-auto px-3 sm:px-4 py-3 sm:py-4 space-y-3.5 sm:space-y-4 max-w-3xl mx-auto w-full no-scrollbar overscroll-contain">
        {/* Loading History State */}
        {isLoadingHistory && (
          <div className="my-auto flex flex-col items-center justify-center text-center py-16 space-y-3">
            <Loader2 className="h-7 w-7 animate-spin text-indigo-600" />
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Loading conversation history...</p>
          </div>
        )}

        {/* Empty State Greeting */}
        {!isLoadingHistory && chatHistory.length === 0 && parsedResults.length === 0 && (
          <div className="my-auto flex flex-col items-center justify-center text-center py-12 sm:py-20 space-y-4 animate-fade-in-up">
            <div className="flex h-16 w-16 items-center justify-center rounded-full overflow-hidden bg-[#703ceb] shadow-lg shadow-[#703ceb]/25 ring-4 ring-[#703ceb]/20 shrink-0">
              <img src={samAvatar} alt="Sam" className="h-full w-full object-cover" />
            </div>

            <div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">Sam</h2>
              <p className="text-xs sm:text-sm font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 mt-0.5">
                Smart Action Manager
              </p>
            </div>

            <p className="text-sm sm:text-base font-semibold text-slate-700 dark:text-slate-200 max-w-md">
              Hi, I'm Sam. How can I help?
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md">
              Type or speak naturally. I automatically parse your intent and manage your tasks, groceries, meals, habits, expenses, notes & reminders.
            </p>
          </div>
        )}

        {/* Message Stream */}
        {!isLoadingHistory &&
          chatHistory.map((msg) => {
            const isUser = msg.role === "user";
            return (
              <div
                key={msg.id}
                className={`flex w-full ${isUser ? "justify-end" : "justify-start items-start gap-3"}`}
              >
                {!isUser && (
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full overflow-hidden bg-[#703ceb] shadow-xs mt-0.5">
                    <img src={samAvatar} alt="Sam" className="h-full w-full object-cover" />
                  </div>
                )}

                <div
                  className={`flex flex-col ${
                    isUser ? "items-end max-w-[85%] sm:max-w-[70%]" : "items-start max-w-[90%] sm:max-w-[80%]"
                  }`}
                >
                  <div
                    className={`rounded-2xl px-4 py-2.5 text-xs sm:text-sm font-medium leading-relaxed whitespace-pre-wrap ${
                      isUser
                        ? "bg-indigo-600 text-white rounded-tr-xs shadow-xs"
                        : "bg-white text-slate-800 dark:bg-[#121215] dark:text-slate-100 border border-slate-200/80 dark:border-slate-800/80 rounded-tl-xs shadow-2xs"
                    }`}
                  >
                    {isUser ? msg.text : renderSamText(msg.text)}
                  </div>
                  {!isUser && msg.recipe && Array.isArray(msg.recipe.ingredients) && msg.recipe.ingredients.length > 0 && (
                    <div className="mt-2 w-full rounded-2xl border border-teal-200/80 bg-white p-3.5 text-xs shadow-xs space-y-2.5 dark:border-teal-800/60 dark:bg-[#121215]">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-extrabold text-sm text-slate-900 dark:text-white">
                            {msg.recipe.dishName}
                          </span>
                          <span className="rounded-md bg-teal-50 px-2 py-0.5 text-[10px] font-bold text-teal-800 dark:bg-teal-900/40 dark:text-teal-200">
                            {msg.recipe.cuisine}
                          </span>
                          {msg.recipe.isApprox && (
                            <span className="rounded-md bg-amber-50 px-1.5 py-0.5 text-[10px] font-bold text-amber-800 dark:bg-amber-900/40 dark:text-amber-200">
                              approx
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                          {msg.recipe.servings} servings · ~{msg.recipe.caloriesApprox} kcal
                        </span>
                      </div>

                      <div className="flex flex-wrap gap-3 text-[11px] text-slate-600 dark:text-slate-300">
                        <span>Prep: <strong>{msg.recipe.prepTime}</strong></span>
                        <span>Cook: <strong>{msg.recipe.cookTime}</strong></span>
                        <span>Difficulty: <strong>{msg.recipe.difficulty}</strong></span>
                      </div>

                      <div>
                        <div className="font-bold text-slate-900 dark:text-white mb-1">
                          Ingredients ({msg.recipe.ingredients.length})
                        </div>
                        <ul className="list-disc pl-4 space-y-0.5 text-slate-700 dark:text-slate-200">
                          {msg.recipe.ingredients.map((ing, iIdx) => (
                            <li key={iIdx}>
                              {ing.name}
                              {ing.quantity || ing.unit ? ` — ${[ing.quantity, ing.unit].filter(Boolean).join(" ")}` : ""}
                            </li>
                          ))}
                        </ul>
                      </div>

                      {msg.recipe.steps?.length > 0 && (
                        <div>
                          <div className="font-bold text-slate-900 dark:text-white mb-1">Steps</div>
                          <ol className="list-decimal pl-4 space-y-1 text-slate-700 dark:text-slate-200">
                            {msg.recipe.steps.map((st, sIdx) => (
                              <li key={sIdx}>{st}</li>
                            ))}
                          </ol>
                        </div>
                      )}

                      <div className="flex flex-wrap gap-2 pt-1 border-t border-slate-100 dark:border-slate-800">
                        <button
                          type="button"
                          onClick={() => {
                            const todayStr = getToday();
                            const key = msg.recipe.dishName.toLowerCase();
                            setRecipePreviews((prev) => ({ ...prev, [key]: msg.recipe }));
                            setExpandedRecipeKey(key);
                            setParsedResults([
                              {
                                type: "meal",
                                actionType: "CREATE_MEAL",
                                entities: {
                                  mealName: msg.recipe.dishName,
                                  mealType: "dinner",
                                  dateStr: todayStr,
                                  day: getWeekdayName(todayStr),
                                  servings: msg.recipe.servings || 2,
                                  ingredients: msg.recipe.ingredients || [],
                                },
                                overwriteChoice: "ask",
                                allowDuplicate: false,
                              },
                            ]);
                          }}
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#703ceb] px-3 py-1.5 text-[11px] font-bold text-white hover:bg-[#5f2fd0] cursor-pointer"
                        >
                          <Utensils className="h-3.5 w-3.5" />
                          Add to Meal Planner
                        </button>
                        <button
                          type="button"
                          onClick={() => handleAddRecipeIngredientsToGrocery(msg.recipe)}
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-teal-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-teal-700 cursor-pointer"
                        >
                          <ShoppingCart className="h-3.5 w-3.5" />
                          Add ingredients to Grocery
                        </button>
                      </div>
                    </div>
                  )}
                  <span className="mt-1 text-[10px] text-slate-400 px-1 font-medium">{msg.time}</span>
                </div>
              </div>
            );
          })}

        {/* Loading Indicator */}
        {isProcessing && (
          <div className="flex justify-start items-center gap-3 w-full animate-fade-in-up">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full overflow-hidden bg-[#703ceb] shadow-xs">
              <img src={samAvatar} alt="Sam" className="h-full w-full object-cover" />
            </div>
            <div className="flex items-center gap-2 rounded-2xl bg-white dark:bg-[#121215] border border-slate-200/80 dark:border-slate-800/80 px-4 py-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
              <Loader2 className="h-4 w-4 animate-spin text-indigo-600" />
              <span>Sam is thinking...</span>
            </div>
          </div>
        )}

        {/* Quick Suggestion Options (e.g. after tapping bare "Add a task") */}
        {!isProcessing && quickOptions.length > 0 && parsedResults.length === 0 && (
          <div className="flex flex-wrap gap-2 pl-10 animate-fade-in-up">
            {quickOptions.map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => handleParseText(opt)}
                className="min-h-[38px] rounded-xl border border-[#703ceb]/35 bg-[#703ceb]/10 px-3 py-1.5 text-xs font-semibold text-[#703ceb] hover:bg-[#703ceb]/20 dark:border-[#a782f7]/40 dark:bg-[#703ceb]/20 dark:text-[#e4d7fe] transition cursor-pointer"
              >
                {opt}
              </button>
            ))}
          </div>
        )}

        {/* Editable Parsed Action Confirmation Cards with Duplicate & Overwrite Warnings */}
        {parsedResults.length > 0 && (
          <div className="flex justify-start items-start gap-3 w-full animate-fade-in-up">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full overflow-hidden bg-[#703ceb] shadow-xs mt-0.5">
              <img src={samAvatar} alt="Sam" className="h-full w-full object-cover" />
            </div>

            <div className="flex flex-col max-w-[92%] sm:max-w-[88%] space-y-3 w-full">
              <div className="rounded-2xl border border-indigo-200/80 bg-white p-3.5 sm:p-4 shadow-sm dark:border-indigo-900/40 dark:bg-[#121215] space-y-3">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2 dark:border-slate-800">
                  <span className="text-xs font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-indigo-600" />
                    {confirmationPromptText ? "Confirm details" : `Review & edit (${parsedResults.length})`}
                  </span>
                  <button
                    type="button"
                    disabled={isSaving}
                    aria-label="Cancel confirmation"
                    onClick={() => {
                      setParsedResults([]);
                      setConfirmationPromptText(null);
                      setStatusMessage({ type: "info", text: "Cancelled — nothing was saved." });
                    }}
                    className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer disabled:opacity-40"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {confirmationPromptText && (
                  <div className="text-xs font-bold text-slate-800 dark:text-slate-200 bg-indigo-50/60 dark:bg-indigo-950/30 p-2.5 rounded-xl border border-indigo-100 dark:border-indigo-900/30">
                    {renderSamText(confirmationPromptText)}
                  </div>
                )}

                <div className="space-y-2.5">
                  {parsedResults.map((res, index) => {
                    if (res.type === "ambiguous") {
                      return (
                        <div
                          key={`amb-${index}`}
                          className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 dark:border-amber-900/40 dark:bg-amber-950/20 text-xs"
                        >
                          <p className="font-bold text-amber-800 dark:text-amber-300 mb-2">
                            Which destination did you mean?
                          </p>
                          <div className="flex flex-wrap gap-2">
                            {(res.ambiguousOptions || []).map((opt) => (
                              <button
                                key={opt.type}
                                type="button"
                                onClick={() => handleResolveAmbiguity(index, opt)}
                                className="rounded-lg border border-amber-300 bg-white px-2.5 py-1 text-xs font-semibold text-amber-900 shadow-xs hover:bg-amber-100 dark:border-amber-700 dark:bg-[#1a1714] dark:text-amber-200"
                              >
                                {opt.label}
                              </button>
                            ))}
                          </div>
                        </div>
                      );
                    }

                    const tagInfo = MODULE_TAGS[res.type] || MODULE_TAGS.task;
                    const TagIcon = tagInfo.icon;
                    const { entities } = res;
                    const duplicateName = findSimilarExisting(res);
                    const existingMeal =
                      res.actionType === "CREATE_MEAL" || res.actionType === "UPDATE_MEAL"
                        ? findExistingMealSlot(entities)
                        : null;

                    return (
                      <div
                        key={`res-${index}`}
                        className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 dark:border-slate-800/80 dark:bg-[#17171a]/70 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <div className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border ${tagInfo.color}`}>
                              <TagIcon className="h-3.5 w-3.5" />
                            </div>
                            <span className={`rounded-md border px-1.5 py-0.5 text-[10px] font-bold uppercase ${tagInfo.color}`}>
                              {tagInfo.label}
                            </span>
                          </div>
                          <button
                            type="button"
                            disabled={isSaving}
                            aria-label="Remove item"
                            onClick={() => setParsedResults((prev) => prev.filter((_, idx) => idx !== index))}
                            className="p-1 text-slate-400 hover:text-rose-600 transition cursor-pointer disabled:opacity-40"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>

                        {res.type === "task" && (
                          <div className="grid grid-cols-2 gap-2 text-xs">
                            <input
                              type="text"
                              value={entities.title || ""}
                              onChange={(e) => updateActionEntity(index, { title: e.target.value })}
                              aria-label="Task title"
                              placeholder="Task title"
                              className="col-span-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-semibold text-slate-900 dark:border-slate-700 dark:bg-[#121218] dark:text-white"
                            />
                            <select
                              value={entities.category || "Personal"}
                              onChange={(e) => updateActionEntity(index, { category: e.target.value })}
                              aria-label="Task category"
                              className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-slate-900 dark:border-slate-700 dark:bg-[#121218] dark:text-white"
                            >
                              {["Personal", "Work", "Shopping", "Health", "Family", "Finance", "Other"].map((c) => (
                                <option key={c} value={c}>{c}</option>
                              ))}
                            </select>
                            <select
                              value={entities.priority || "Medium"}
                              onChange={(e) => updateActionEntity(index, { priority: e.target.value })}
                              aria-label="Task priority"
                              className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-slate-900 dark:border-slate-700 dark:bg-[#121218] dark:text-white"
                            >
                              {["High", "Medium", "Low"].map((p) => (
                                <option key={p} value={p}>{p} Priority</option>
                              ))}
                            </select>
                            <input
                              type="date"
                              value={String(entities.dueDate || "").slice(0, 10)}
                              onChange={(e) => updateActionEntity(index, { dueDate: e.target.value })}
                              aria-label="Due date"
                              className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-slate-900 dark:border-slate-700 dark:bg-[#121218] dark:text-white"
                            />
                            <input
                              type="time"
                              value={entities.time || ""}
                              onChange={(e) => updateActionEntity(index, { time: e.target.value })}
                              aria-label="Due time"
                              className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-slate-900 dark:border-slate-700 dark:bg-[#121218] dark:text-white"
                            />
                          </div>
                        )}

                        {res.type === "expense" && (
                          <div className="grid grid-cols-2 gap-2 text-xs">
                            <input
                              type="text"
                              value={entities.title || ""}
                              onChange={(e) => updateActionEntity(index, { title: e.target.value })}
                              aria-label="Expense title"
                              placeholder="Description"
                              className="col-span-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-semibold text-slate-900 dark:border-slate-700 dark:bg-[#121218] dark:text-white"
                            />
                            <input
                              type="number"
                              step="0.01"
                              value={entities.amount ?? ""}
                              onChange={(e) => updateActionEntity(index, { amount: e.target.value })}
                              aria-label="Amount"
                              placeholder="Amount"
                              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-bold text-slate-900 dark:border-slate-700 dark:bg-[#121218] dark:text-white"
                            />
                            <input
                              type="text"
                              value={entities.currency || currency}
                              onChange={(e) => updateActionEntity(index, { currency: e.target.value.toUpperCase() })}
                              aria-label="Currency"
                              maxLength={5}
                              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-bold uppercase text-slate-900 dark:border-slate-700 dark:bg-[#121218] dark:text-white"
                            />
                            <select
                              value={normalizeExpenseCategory(entities.category || "Other", entities.type || "expense")}
                              onChange={(e) => updateActionEntity(index, { category: e.target.value })}
                              aria-label="Expense category"
                              className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-slate-900 dark:border-slate-700 dark:bg-[#121218] dark:text-white"
                            >
                              {(entities.type === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES).map((c) => (
                                <option key={c.id} value={c.id}>{c.label}</option>
                              ))}
                            </select>
                            <input
                              type="date"
                              value={String(entities.date || getToday()).slice(0, 10)}
                              onChange={(e) => updateActionEntity(index, { date: e.target.value })}
                              aria-label="Transaction date"
                              className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-slate-900 dark:border-slate-700 dark:bg-[#121218] dark:text-white"
                            />
                          </div>
                        )}

                        {res.type === "habit" && (
                          <div className="grid grid-cols-2 gap-2 text-xs">
                            <input
                              type="text"
                              value={entities.habitName || entities.name || ""}
                              onChange={(e) => updateActionEntity(index, { habitName: e.target.value })}
                              aria-label="Habit name"
                              placeholder="Habit name"
                              className="col-span-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-semibold text-slate-900 dark:border-slate-700 dark:bg-[#121218] dark:text-white"
                            />
                            <select
                              value={entities.frequency || "daily"}
                              onChange={(e) => updateActionEntity(index, { frequency: e.target.value })}
                              aria-label="Habit frequency"
                              className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-slate-900 dark:border-slate-700 dark:bg-[#121218] dark:text-white"
                            >
                              <option value="daily">Daily</option>
                              <option value="weekdays">Weekdays</option>
                              <option value="weekends">Weekends</option>
                            </select>
                            <input
                              type="text"
                              value={entities.target || ""}
                              onChange={(e) => updateActionEntity(index, { target: e.target.value })}
                              aria-label="Habit target"
                              placeholder="Target (e.g. 2L, 30 min)"
                              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-slate-900 dark:border-slate-700 dark:bg-[#121218] dark:text-white"
                            />
                          </div>
                        )}

                        {res.type === "meal" && (() => {
                          const dishName = (entities.mealName || entities.name || "").trim();
                          const dishKey = dishName.toLowerCase();
                          const recipe = recipePreviews[dishKey];
                          const isLoadingRec = recipeLoadingKey === dishKey;
                          const isExpanded = expandedRecipeKey === dishKey;

                          return (
                            <div className="space-y-2">
                              <div className="grid grid-cols-2 gap-2 text-xs">
                                <input
                                  type="text"
                                  value={entities.mealName || entities.name || ""}
                                  onChange={(e) => updateActionEntity(index, { mealName: e.target.value })}
                                  aria-label="Meal name"
                                  placeholder="Dish name"
                                  className="col-span-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-semibold text-slate-900 dark:border-slate-700 dark:bg-[#121218] dark:text-white"
                                />
                                <select
                                  value={(entities.mealType || "dinner").toLowerCase()}
                                  onChange={(e) => updateActionEntity(index, { mealType: e.target.value })}
                                  aria-label="Meal slot"
                                  className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-slate-900 dark:border-slate-700 dark:bg-[#121218] dark:text-white"
                                >
                                  <option value="breakfast">Breakfast</option>
                                  <option value="lunch">Lunch</option>
                                  <option value="dinner">Dinner</option>
                                  <option value="snack">Snack</option>
                                </select>
                                <input
                                  type="date"
                                  value={String(entities.dateStr || getToday()).slice(0, 10)}
                                  onChange={(e) => updateActionEntity(index, { dateStr: e.target.value, day: getWeekdayName(e.target.value) })}
                                  aria-label="Meal date"
                                  className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-slate-900 dark:border-slate-700 dark:bg-[#121218] dark:text-white"
                                />
                              </div>

                              {/* Auto-generated AI Recipe Preview */}
                              {isLoadingRec && (
                                <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-[11px] text-slate-600 dark:border-slate-700 dark:bg-[#121218] dark:text-slate-300">
                                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[#703ceb]" />
                                  <span>Generating recipe for {dishName}...</span>
                                </div>
                              )}

                              {!isLoadingRec && recipe && (
                                <div className="rounded-xl border border-teal-200/80 bg-white p-2.5 text-[11px] space-y-2 dark:border-teal-800/60 dark:bg-[#121218]">
                                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      <span className="font-bold text-slate-900 dark:text-white">
                                        {recipe.dishName} Recipe
                                      </span>
                                      <span className="rounded-md bg-teal-50 px-1.5 py-0.5 text-[10px] font-semibold text-teal-800 dark:bg-teal-900/40 dark:text-teal-200">
                                        {recipe.cuisine}
                                      </span>
                                      {recipe.isApprox && (
                                        <span className="rounded-md bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800 dark:bg-amber-900/40 dark:text-amber-200">
                                          approx
                                        </span>
                                      )}
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() => setExpandedRecipeKey(isExpanded ? null : dishKey)}
                                      className="text-[10px] font-bold text-[#703ceb] dark:text-[#b794ff] hover:underline cursor-pointer"
                                    >
                                      {isExpanded ? "Hide" : "View"}
                                    </button>
                                  </div>

                                  <div className="flex flex-wrap gap-2 text-[10px] text-slate-600 dark:text-slate-300">
                                    <span>Prep: <strong>{recipe.prepTime}</strong></span>
                                    <span>Cook: <strong>{recipe.cookTime}</strong></span>
                                    <span>~<strong>{recipe.caloriesApprox}</strong> kcal</span>
                                    <span>{recipe.difficulty}</span>
                                    <span>{recipe.servings} servings</span>
                                  </div>

                                  {isExpanded && (
                                    <div className="space-y-2 border-t border-slate-100 pt-2 dark:border-slate-800">
                                      <div>
                                        <div className="font-bold text-slate-800 dark:text-slate-200 mb-1">
                                          Ingredients ({recipe.ingredients.length})
                                        </div>
                                        <ul className="list-disc pl-4 space-y-0.5 text-slate-700 dark:text-slate-300">
                                          {recipe.ingredients.map((ing, iIdx) => (
                                            <li key={iIdx}>
                                              {ing.name}
                                              {(ing.quantity || ing.unit) ? ` — ${[ing.quantity, ing.unit].filter(Boolean).join(" ")}` : ""}
                                            </li>
                                          ))}
                                        </ul>
                                      </div>

                                      {recipe.steps?.length > 0 && (
                                        <div>
                                          <div className="font-bold text-slate-800 dark:text-slate-200 mb-1">
                                            Steps
                                          </div>
                                          <ol className="list-decimal pl-4 space-y-0.5 text-slate-700 dark:text-slate-300">
                                            {recipe.steps.map((st, sIdx) => (
                                              <li key={sIdx}>{st}</li>
                                            ))}
                                          </ol>
                                        </div>
                                      )}

                                      {recipe.note && (
                                        <p className="text-[10px] italic text-slate-500 dark:text-slate-400">
                                          {recipe.note}
                                        </p>
                                      )}

                                      <div className="flex flex-wrap items-center gap-2 pt-0.5">
                                        {recipe.ingredients?.length > 0 && (
                                          <button
                                            type="button"
                                            onClick={() => handleAddRecipeIngredientsToGrocery(recipe)}
                                            className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg bg-teal-600 px-3 py-1 text-[11px] font-bold text-white hover:bg-teal-700 cursor-pointer"
                                          >
                                            <ShoppingCart className="h-3.5 w-3.5" />
                                            Add ingredients to Grocery
                                          </button>
                                        )}
                                        <button
                                          type="button"
                                          disabled={recipeLoadingKey === dishKey}
                                          onClick={() => {
                                            setRecipeLoadingKey(dishKey);
                                            getRecipeForDish(dishName, entities.servings || 2, {
                                              forceRegenerate: true,
                                              userId: authUser?.id || null,
                                            })
                                              .then((rec) => {
                                                if (rec) setRecipePreviews((prev) => ({ ...prev, [dishKey]: rec }));
                                              })
                                              .finally(() => setRecipeLoadingKey((c) => (c === dishKey ? null : c)));
                                          }}
                                          className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-[#1a1a22] dark:text-slate-200 cursor-pointer disabled:opacity-50"
                                        >
                                          Regenerate
                                        </button>
                                      </div>
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          );
                        })()}

                        {res.type === "grocery" && (
                          <div className="grid grid-cols-2 gap-2 text-xs">
                            <input
                              type="text"
                              value={Array.isArray(entities.items) ? entities.items.join(", ") : entities.name || ""}
                              onChange={(e) =>
                                updateActionEntity(index, {
                                  items: e.target.value.split(",").map((s) => s.trim()).filter(Boolean),
                                })
                              }
                              aria-label="Grocery items"
                              placeholder="Items (comma-separated)"
                              className="col-span-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-semibold text-slate-900 dark:border-slate-700 dark:bg-[#121218] dark:text-white"
                            />
                            {entities.date && (
                              <input
                                type="date"
                                value={String(entities.date).slice(0, 10)}
                                onChange={(e) => updateActionEntity(index, { date: e.target.value })}
                                aria-label="Grocery target date"
                                className="col-span-2 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-slate-900 dark:border-slate-700 dark:bg-[#121218] dark:text-white"
                              />
                            )}
                          </div>
                        )}

                        {res.type === "reminder" && (
                          <div className="grid grid-cols-2 gap-2 text-xs">
                            <input
                              type="text"
                              value={entities.title || ""}
                              onChange={(e) => updateActionEntity(index, { title: e.target.value })}
                              aria-label="Reminder title"
                              className="col-span-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-semibold text-slate-900 dark:border-slate-700 dark:bg-[#121218] dark:text-white"
                            />
                            <input
                              type="date"
                              value={String(entities.date || getToday()).slice(0, 10)}
                              onChange={(e) => updateActionEntity(index, { date: e.target.value })}
                              aria-label="Reminder date"
                              className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-slate-900 dark:border-slate-700 dark:bg-[#121218] dark:text-white"
                            />
                            <input
                              type="time"
                              value={entities.time || "09:00"}
                              onChange={(e) => updateActionEntity(index, { time: e.target.value })}
                              aria-label="Reminder time"
                              className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-slate-900 dark:border-slate-700 dark:bg-[#121218] dark:text-white"
                            />
                          </div>
                        )}

                        {res.type === "note" && (
                          <div className="space-y-1.5 text-xs">
                            <input
                              type="text"
                              value={entities.heading || entities.title || ""}
                              onChange={(e) => updateActionEntity(index, { heading: e.target.value })}
                              aria-label="Note title"
                              className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-semibold text-slate-900 dark:border-slate-700 dark:bg-[#121218] dark:text-white"
                            />
                            <textarea
                              rows={2}
                              value={entities.description || ""}
                              onChange={(e) => updateActionEntity(index, { description: e.target.value })}
                              aria-label="Note content"
                              className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-slate-900 dark:border-slate-700 dark:bg-[#121218] dark:text-white"
                            />
                          </div>
                        )}

                        {duplicateName && !res.allowDuplicate && (
                          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-2 text-[11px] font-semibold text-amber-900 dark:border-amber-600/40 dark:bg-amber-950/30 dark:text-amber-200">
                            <span className="flex items-center gap-1.5">
                              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                              Similar item exists: <strong>{duplicateName}</strong>. Add anyway?
                            </span>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setParsedResults((prev) => prev.filter((_, idx) => idx !== index));
                                  setStatusMessage({ type: "info", text: "Skipped — nothing was saved for that item." });
                                }}
                                className="rounded-md bg-white px-2 py-0.5 text-[10px] font-bold text-slate-700 border border-slate-300 hover:bg-slate-100 cursor-pointer"
                              >
                                Skip
                              </button>
                              <button
                                type="button"
                                onClick={() => updateActionMeta(index, { allowDuplicate: true })}
                                className="rounded-md bg-amber-600 px-2 py-0.5 text-[10px] font-bold text-white hover:bg-amber-700 cursor-pointer"
                              >
                                Add anyway
                              </button>
                            </div>
                          </div>
                        )}

                        {existingMeal && (
                          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-2 text-[11px] font-semibold text-amber-900 dark:border-amber-600/40 dark:bg-amber-950/30 dark:text-amber-200">
                            <span className="flex items-center gap-1.5">
                              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                              {existingMeal.day} {existingMeal.type} already has{" "}
                              <strong>{existingMeal.name}</strong>. Replace with{" "}
                              <strong>{entities.mealName || entities.name}</strong>?
                            </span>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => updateActionMeta(index, { overwriteChoice: "keep" })}
                                className={`rounded-md px-2 py-0.5 text-[10px] font-bold border cursor-pointer ${
                                  res.overwriteChoice === "keep"
                                    ? "bg-slate-800 text-white border-slate-800"
                                    : "bg-white text-slate-700 border-slate-300 hover:bg-slate-100"
                                }`}
                              >
                                Keep existing
                              </button>
                              <button
                                type="button"
                                onClick={() => updateActionMeta(index, { overwriteChoice: "replace" })}
                                className={`rounded-md px-2 py-0.5 text-[10px] font-bold cursor-pointer ${
                                  res.overwriteChoice === "replace"
                                    ? "bg-amber-700 text-white"
                                    : "bg-amber-500 text-white hover:bg-amber-600"
                                }`}
                              >
                                Replace
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={() => {
                      setParsedResults([]);
                      setConfirmationPromptText(null);
                      setStatusMessage({ type: "info", text: "Cancelled — nothing was saved." });
                    }}
                    className="min-h-[38px] rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer disabled:opacity-40"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveAll}
                    disabled={
                      isSaving ||
                      isProcessing ||
                      parsedResults.some((r) => r.type === "ambiguous")
                    }
                    className="min-h-[38px] flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-1.5 text-xs font-bold text-white shadow-xs transition hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                  >
                    {isSaving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
                    {isSaving ? "Saving..." : "Confirm & Save to Minddo"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Anchor element for smooth auto-scrolling */}
        <div ref={messagesEndRef} />
      </div>

      {/* Fixed Chat Composer at Bottom */}
      <div className="shrink-0 border-t border-slate-200/80 bg-white/95 dark:border-slate-800/80 dark:bg-[#121214]/95 backdrop-blur-md px-3 sm:px-4 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom,0.75rem))] z-20">
        <div className="max-w-3xl mx-auto w-full">
          {/* Status Alert if any */}
          {statusMessage && (
            <div
              className={`mb-2 flex items-center justify-between rounded-xl border px-3 py-1.5 text-xs font-semibold ${
                statusMessage.type === "error"
                  ? "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900/40 dark:bg-rose-950/30 dark:text-rose-300"
                  : "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/40 dark:bg-emerald-950/30 dark:text-emerald-300"
              }`}
            >
              <span className="truncate">{renderSamText(statusMessage.text)}</span>
              <button type="button" onClick={() => setStatusMessage(null)} className="ml-2">
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {/* Voice Error Alert */}
          {voiceError && (
            <div className="mb-2 flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 dark:border-rose-900/40 dark:bg-rose-950/30 dark:text-rose-300">
              <span className="truncate">{voiceError}</span>
              <button type="button" onClick={() => setVoiceError(null)} className="ml-2">
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {/* Prompt Chips (above composer, horizontally scrollable, never covers input) */}
          <div
            className="mb-2 flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5"
            aria-label="Quick prompts"
          >
            {[
              "Add a task",
              "Plan my week",
              "What's on my plate?",
              "Organize my groceries",
              "Meal ideas",
              "Budget check",
            ].map((prompt) => (
              <button
                key={prompt}
                type="button"
                disabled={isProcessing}
                onClick={() => handleParseText(prompt)}
                className="shrink-0 min-h-[36px] rounded-full border border-[#703ceb]/30 bg-[#703ceb]/8 px-3 py-1 text-xs font-semibold text-[#703ceb] hover:bg-[#703ceb]/15 dark:border-[#8c56f2]/40 dark:bg-[#703ceb]/15 dark:text-[#d0bdfb] dark:hover:bg-[#703ceb]/25 transition cursor-pointer disabled:opacity-50 whitespace-nowrap"
              >
                {prompt}
              </button>
            ))}
          </div>

          {/* Composer Box */}
          <form onSubmit={handleFormSubmit} className="relative flex items-end gap-2">
            <div className="relative flex-1 flex items-center rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#1a1a1e] focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-500/20 shadow-2xs transition">
              <textarea
                ref={inputRef}
                value={commandText}
                onChange={(e) => {
                  setCommandText(e.target.value);
                  e.target.style.height = "auto";
                  e.target.style.height = `${Math.min(e.target.scrollHeight, 128)}px`;
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    handleFormSubmit();
                  }
                }}
                rows={1}
                placeholder="Message Sam..."
                className="w-full resize-none bg-transparent px-3.5 py-2.5 sm:px-4 sm:py-3 pr-10 text-xs sm:text-sm font-medium text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none max-h-32 min-h-[42px]"
              />

              <button
                type="button"
                onClick={handleMicClick}
                title={isListening ? "Stop listening" : "Voice input"}
                className={`absolute right-2 bottom-2 flex h-7.5 w-7.5 items-center justify-center rounded-xl transition cursor-pointer ${
                  isListening
                    ? "bg-rose-600 text-white animate-pulse"
                    : "text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                }`}
              >
                {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
              </button>
            </div>

            <button
              type="submit"
              disabled={!commandText.trim() || isProcessing}
              title="Send message to Sam"
              className="flex h-10.5 w-10.5 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-md shadow-indigo-600/25 transition hover:bg-indigo-700 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer mb-0.5"
            >
              {isProcessing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            </button>
          </form>

          <p className="hidden sm:block text-[10px] text-center text-slate-400 dark:text-slate-500 mt-1.5 font-medium">
            Sam automatically updates your tasks, expenses, groceries, meals, habits & reminders.
          </p>
        </div>
      </div>
    </div>
  );
}
