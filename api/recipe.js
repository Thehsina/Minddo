import { generateRecipeWithFreeAI } from "../server/samBackend.js";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "METHOD_NOT_ALLOWED" });
  }

  try {
    const { dishName, servings = 2, cuisineHint = "", forceRegenerate = false, userId } = req.body || {};
    if (!dishName || typeof dishName !== "string") {
      return res.status(400).json({ error: "INVALID_REQUEST" });
    }

    const result = await generateRecipeWithFreeAI({
      dishName,
      servings,
      cuisineHint,
      forceRegenerate: Boolean(forceRegenerate),
      geminiKey: process.env.GEMINI_API_KEY,
      groqKey: process.env.GROQ_API_KEY,
      userId: userId || req.headers["x-forwarded-for"] || "anon",
    });

    // Always return 200 so browser never logs red 5xx errors during graceful fallback
    return res.status(200).json(result);
  } catch (err) {
    console.error("[Vercel /api/recipe Error]:", err.message);
    return res.status(200).json({ fallback: true, error: "AI_UNAVAILABLE" });
  }
}
