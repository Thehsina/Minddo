import { generateRecipeWithOpenAI } from "../server/samBackend.js";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "METHOD_NOT_ALLOWED", message: "Only POST requests are allowed." });
  }

  try {
    const { dishName, servings = 2, cuisineHint = "" } = req.body || {};
    if (!dishName || typeof dishName !== "string") {
      return res.status(400).json({ error: "INVALID_REQUEST", message: "dishName string is required." });
    }

    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      return res.status(503).json({
        error: "MISSING_API_KEY",
        message: "OPENAI_API_KEY is not configured.",
      });
    }

    const recipe = await generateRecipeWithOpenAI({ dishName, servings, cuisineHint, apiKey });
    return res.status(200).json({ success: true, data: recipe });
  } catch (err) {
    console.error("[Vercel Function Error] /api/recipe:", err);
    return res.status(500).json({
      error: "SERVER_ERROR",
      message: "Could not generate recipe right now. Please try again.",
    });
  }
}
