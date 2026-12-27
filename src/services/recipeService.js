// src/services/recipeService.js
// Generates full structured recipes via /api/recipe (OpenAI gpt-4o-mini) for ANY dish worldwide,
// caches results in localStorage, and falls back gracefully to offline culinary generation labeled "approx".

import { suggestIngredients } from "./aiIngredientService.js";

const CACHE_KEY = "minddo.recipeCache.v1";

function readCache() {
  try {
    if (typeof localStorage === "undefined") return {};
    const raw = localStorage.getItem(CACHE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function writeCache(cache) {
  try {
    if (typeof localStorage === "undefined") return;
    const entries = Object.entries(cache);
    const trimmed = entries.length > 60 ? Object.fromEntries(entries.slice(-60)) : cache;
    localStorage.setItem(CACHE_KEY, JSON.stringify(trimmed));
  } catch {
    // ignore storage quota errors
  }
}

function buildApproxOfflineRecipe(dishName, servings = 2, aiIngResult = null) {
  const cleanName = String(dishName || "Meal").trim();
  const ingredients =
    aiIngResult && Array.isArray(aiIngResult.ingredients) && aiIngResult.ingredients.length > 0
      ? aiIngResult.ingredients
      : [
          { name: `${cleanName} main ingredients`, quantity: "1", unit: "batch" },
          { name: "Salt", quantity: "to taste", unit: "" },
          { name: "Cooking oil or ghee", quantity: "1", unit: "tbsp" },
        ];

  const hasDetailed = Boolean(aiIngResult && aiIngResult.ingredients && aiIngResult.ingredients.length >= 3);
  const cuisine = aiIngResult?.cuisine || "Global";

  const steps = hasDetailed
    ? [
        `Prep and measure all ingredients for ${cleanName} (${ingredients.slice(0, 3).map((i) => i.name).join(", ")}${ingredients.length > 3 ? ", etc." : ""}).`,
        `Heat pan/pot over medium heat and prepare the base aromatics or batter according to traditional ${cuisine} method.`,
        `Combine the main ingredients and cook gently until tender, aromatic, and evenly seasoned.`,
        `Taste, adjust salt/spice, and serve warm (${servings} servings).`,
      ]
    : [
        `Prepare fresh ingredients for ${cleanName} for ${servings} servings.`,
        `Cook following your preferred recipe or connect OPENAI_API_KEY in .env.local for full AI step-by-step instructions.`,
        `Taste, adjust seasoning, and serve warm.`,
      ];

  return {
    source: "offline_approx",
    recognized: hasDetailed,
    dishName: cleanName,
    cuisine,
    prepTime: hasDetailed ? "20 mins" : "15 mins",
    cookTime: hasDetailed ? "30 mins" : "25 mins",
    servings: Number(servings) || 2,
    difficulty: hasDetailed ? "Medium" : "Easy",
    caloriesApprox: hasDetailed ? 420 : 380,
    isApprox: true,
    note: "Approx offline preview — configure OPENAI_API_KEY for full AI recipes for any dish.",
    ingredients,
    steps,
  };
}

export async function getRecipeForDish(dishName, servings = 2) {
  const cleanName = String(dishName || "").trim();
  if (!cleanName) return null;

  const cacheKey = `${cleanName.toLowerCase()}__${Number(servings) || 2}`;
  const cache = readCache();
  if (cache[cacheKey] && Array.isArray(cache[cacheKey].ingredients) && cache[cacheKey].ingredients.length > 0) {
    return { ...cache[cacheKey], cached: true };
  }

  // 1. Try real OpenAI backend endpoint (/api/recipe)
  try {
    const res = await fetch("/api/recipe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ dishName: cleanName, servings: Number(servings) || 2 }),
    });
    if (res.ok) {
      const json = await res.json();
      if (json?.success && json?.data && json.data.ingredients?.length > 0) {
        const recipe = {
          source: "openai",
          isApprox: Boolean(json.data.isApprox),
          ...json.data,
        };
        cache[cacheKey] = recipe;
        writeCache(cache);
        return recipe;
      }
    }
  } catch {
    // Graceful fallback below when API server or key is unavailable
  }

  // 2. Graceful offline culinary engine fallback (clearly labeled "approx")
  let ingResult = null;
  try {
    ingResult = await suggestIngredients(cleanName, Number(servings) || 2);
  } catch {
    ingResult = null;
  }

  const approx = buildApproxOfflineRecipe(cleanName, servings, ingResult);
  if (approx.recognized) {
    cache[cacheKey] = approx;
    writeCache(cache);
  }
  return approx;
}
