// src/services/recipeService.js
// Unlimited-feeling recipe pipeline:
//   1. Local cache (localStorage) — instant, $0, unlimited
//   2. Shared Supabase recipe_cache table — instant across all users, $0
//   3. Starter multi-cuisine seeded cache (Indian/Kerala, Arabic, Western, Asian, etc.) — instant, $0
//   4. Free backend AI (/api/recipe -> Gemini free tier, Groq free backup) ONLY on cache miss / Regenerate
//   5. Automatically saves every new AI recipe back to local + shared Supabase cache.
// Never exposes API keys or technical config errors to users.

import { supabase, isSupabaseConfigured, isLocalDemo } from "../supabase.js";
import { findSeededRecipe } from "../data/seededRecipes.js";
import { suggestIngredients } from "./aiIngredientService.js";

const CACHE_KEY = "minddo.recipeCache.v2";

function slugifyDish(name = "") {
  return String(name || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function readLocalCache() {
  try {
    if (typeof localStorage === "undefined") return {};
    const raw = localStorage.getItem(CACHE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function writeLocalCache(cache) {
  try {
    if (typeof localStorage === "undefined") return;
    const entries = Object.entries(cache);
    const trimmed = entries.length > 100 ? Object.fromEntries(entries.slice(-100)) : cache;
    localStorage.setItem(CACHE_KEY, JSON.stringify(trimmed));
  } catch {
    // ignore storage quota errors
  }
}

async function readSharedSupabaseCache(slug) {
  if (isLocalDemo() || !isSupabaseConfigured || !supabase || !slug) return null;
  try {
    const { data, error } = await supabase
      .from("recipe_cache")
      .select("slug, dish_name, cuisine, prep_time, cook_time, servings, difficulty, calories_approx, ingredients, steps, provider")
      .eq("slug", slug)
      .maybeSingle();

    if (error || !data || !Array.isArray(data.ingredients) || data.ingredients.length === 0) {
      return null;
    }

    return {
      source: "shared_cache",
      cached: true,
      recognized: true,
      isApprox: false,
      dishName: data.dish_name,
      cuisine: data.cuisine || "Global",
      prepTime: data.prep_time || "15 mins",
      cookTime: data.cook_time || "25 mins",
      servings: data.servings || 2,
      difficulty: data.difficulty || "Medium",
      caloriesApprox: data.calories_approx || 400,
      ingredients: data.ingredients,
      steps: Array.isArray(data.steps) ? data.steps : [],
    };
  } catch {
    return null;
  }
}

async function writeSharedSupabaseCache(slug, recipe) {
  if (isLocalDemo() || !isSupabaseConfigured || !supabase || !slug || !recipe || recipe.isApprox) return;
  try {
    await supabase.from("recipe_cache").upsert(
      {
        slug,
        dish_name: recipe.dishName,
        cuisine: recipe.cuisine || "Global",
        prep_time: recipe.prepTime || "15 mins",
        cook_time: recipe.cookTime || "25 mins",
        servings: Number(recipe.servings) || 2,
        difficulty: recipe.difficulty || "Medium",
        calories_approx: Number(recipe.caloriesApprox) || 400,
        ingredients: recipe.ingredients || [],
        steps: recipe.steps || [],
        provider: recipe.source || "ai",
      },
      { onConflict: "slug" }
    );
  } catch {
    // non-fatal if recipe_cache table isn't created yet
  }
}

export async function getRecipeForDish(dishName, servings = 2, { forceRegenerate = false, userId = null } = {}) {
  const cleanName = String(dishName || "").trim();
  if (!cleanName) return null;

  const safeServings = Math.max(1, Math.min(12, Number(servings) || 2));
  const slug = slugifyDish(cleanName);
  const localKey = `${slug}__${safeServings}`;
  const localCache = readLocalCache();

  if (!forceRegenerate) {
    // 1. Instant local cache hit (zero AI call)
    if (localCache[localKey]?.ingredients?.length > 0) {
      return { ...localCache[localKey], cached: true };
    }

    // 2. Shared Supabase cache hit across all Minddo users (zero AI call)
    const sharedHit = await readSharedSupabaseCache(slug);
    if (sharedHit) {
      localCache[localKey] = sharedHit;
      writeLocalCache(localCache);
      return sharedHit;
    }

    // 3. Starter multi-cuisine seeded cache hit (zero AI call)
    const seeded = findSeededRecipe(cleanName, safeServings);
    if (seeded) {
      localCache[localKey] = seeded;
      writeLocalCache(localCache);
      return seeded;
    }
  }

  // 4. Cache miss (or user requested Regenerate) -> call Free Backend AI (Gemini primary, Groq backup)
  try {
    const res = await fetch("/api/recipe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        dishName: cleanName,
        servings: safeServings,
        forceRegenerate,
        userId,
      }),
    });

    if (res.ok) {
      const json = await res.json();
      if (json?.success && json?.data?.ingredients?.length > 0) {
        const recipe = {
          ...json.data,
          source: json.provider || json.data.source || "free_ai",
          cached: Boolean(json.cached),
          isApprox: Boolean(json.data.isApprox),
        };
        localCache[localKey] = recipe;
        writeLocalCache(localCache);
        writeSharedSupabaseCache(slug, recipe);
        return recipe;
      }
      if (json?.quotaExceeded) {
        // Check if we can gracefully serve a seeded recipe even during fair-limit pause
        const fallbackSeed = findSeededRecipe(cleanName, safeServings);
        if (fallbackSeed) return fallbackSeed;
        return {
          source: "quota_paused",
          recognized: false,
          isApprox: true,
          dishName: cleanName,
          cuisine: "Custom",
          prepTime: "—",
          cookTime: "—",
          servings: safeServings,
          difficulty: "Easy",
          caloriesApprox: null,
          note: "You've reached today's fresh recipe limit. You can still add this dish, edit ingredients, or try again tomorrow.",
          ingredients: [],
          steps: [],
        };
      }
    }
  } catch {
    // gracefully fall through below
  }

  // 5. Fallback if free AI is temporarily unavailable/offline — zero technical/key messages
  let ingResult = null;
  try {
    ingResult = await suggestIngredients(cleanName, safeServings);
  } catch {
    ingResult = null;
  }

  if (ingResult?.recognized && Array.isArray(ingResult.ingredients) && ingResult.ingredients.length >= 2) {
    const approx = {
      source: "approx_local",
      recognized: true,
      isApprox: true,
      dishName: cleanName,
      cuisine: ingResult.cuisine || "Regional",
      prepTime: "20 mins",
      cookTime: "30 mins",
      servings: safeServings,
      difficulty: "Medium",
      caloriesApprox: 420,
      note: "Estimated recipe — feel free to edit ingredients or tap Regenerate anytime.",
      ingredients: ingResult.ingredients,
      steps: [
        `Prep and measure all ingredients for ${cleanName} (${ingResult.ingredients.slice(0, 3).map((i) => i.name).join(", ")}).`,
        `Cook aromatics and base ingredients over medium heat.`,
        `Combine remaining ingredients and simmer until tender and flavorful.`,
        `Taste, adjust seasoning, and serve warm (${safeServings} servings).`,
      ],
    };
    localCache[localKey] = approx;
    writeLocalCache(localCache);
    return approx;
  }

  // Honest, friendly empty recipe state (NO fake "main ingredients" placeholder!)
  return {
    source: "custom_manual",
    recognized: false,
    isApprox: true,
    dishName: cleanName,
    cuisine: "Custom",
    prepTime: "—",
    cookTime: "—",
    servings: safeServings,
    difficulty: "Custom",
    caloriesApprox: null,
    note: `We don't have a saved recipe for "${cleanName}" yet. You can save the meal now and add your ingredients or tap Regenerate when connected.`,
    ingredients: [],
    steps: [],
  };
}
