/**
 * Thin wrapper around the Google Gemini API (generativelanguage.googleapis.com).
 * Requires GEMINI_API_KEY in .env — get a free-tier key at https://aistudio.google.com/apikey
 *
 * Uses Node's built-in fetch (Node 18+), no extra package needed.
 */

const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-1.5-flash";

async function askGemini(prompt, { temperature = 0.7 } = {}) {
  const rawApiKey =
    process.env.GEMINI_API_KEY ||
    process.env.GIMINI_API_KEY ||
    process.env.GOOGLE_API_KEY ||
    process.env.GOOGLE_GENERATIVE_AI_API_KEY;
  const apiKey = rawApiKey?.trim().replace(/^\+\s*/, "");
  if (!apiKey) {
    const err = new Error(
      "Gemini API key is not set. Add GEMINI_API_KEY to server/.env, then restart the backend server."
    );
    err.status = 503;
    throw err;
  }

  // Google now issues "auth keys" (format: AQ....) by default for all new
  // Gemini API keys, replacing the old "standard" keys (format: AIzaSy...).
  // Auth keys are only recognized via the x-goog-api-key header — the old
  // ?key=... query-parameter method returns exactly the generic 401 you're
  // likely fixing right now ("Expected OAuth 2 access token, login cookie...")
  // for any key in the new format. The header works for both key types.
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": apiKey,
    },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { temperature },
    }),
  });

  if (!response.ok) {
    let detail = await response.text();
    try {
      const parsed = JSON.parse(detail);
      detail = parsed?.error?.message || detail;
    } catch {
      // Keep the original response text when Google does not return JSON.
    }
    const err = new Error(`Gemini API error (${response.status}): ${detail}`);
    err.status = 502;
    throw err;
  }

  const data = await response.json();
  const text = data?.candidates?.[0]?.content?.parts?.map((part) => part.text || "").join("").trim();
  if (!text) {
    const err = new Error("Gemini returned an empty response.");
    err.status = 502;
    throw err;
  }
  return text;
}

module.exports = { askGemini };
