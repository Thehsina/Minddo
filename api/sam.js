import { processSamMessage } from "../server/samBackend.js";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "METHOD_NOT_ALLOWED" });
  }

  try {
    const { message, chatHistory, context, userId } = req.body || {};
    if (!message || typeof message !== "string") {
      return res.status(400).json({ error: "INVALID_REQUEST" });
    }

    const result = await processSamMessage({
      message,
      chatHistory,
      context,
      geminiKey: process.env.GEMINI_API_KEY,
      groqKey: process.env.GROQ_API_KEY,
      userId: userId || context?.user_id || req.headers["x-forwarded-for"] || "anon",
    });

    // Always return 200 for graceful fallback so frontend never logs noisy 5xx/503 console errors
    return res.status(200).json(result);
  } catch (err) {
    console.error("[Vercel /api/sam Error]:", err.message);
    return res.status(200).json({ fallback: true, error: "AI_UNAVAILABLE" });
  }
}
