// lib/universal/gemini.ts — tiny server-side Gemini client (REST, no SDK needed).
// Env: GEMINI_API_KEY (required to enable), GEMINI_MODEL (optional, default "gemini-flash-latest").

export const GEMINI_KEY = process.env.GEMINI_API_KEY || "";
const MODEL = process.env.GEMINI_MODEL || "gemini-flash-latest";

/** Ask Gemini for JSON. Returns null on any problem so callers can fall back. */
export async function geminiJSON<T>(system: string, user: string, timeoutMs = 15000): Promise<T | null> {
  if (!GEMINI_KEY) return null;
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(MODEL)}:generateContent`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": GEMINI_KEY },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: system }] },
          contents: [{ role: "user", parts: [{ text: user }] }],
          generationConfig: { responseMimeType: "application/json", temperature: 0.3, maxOutputTokens: 2048 },
        }),
        signal: AbortSignal.timeout(timeoutMs),
      }
    );
    if (!res.ok) return null;
    const json = (await res.json()) as any;
    const text: string = (json.candidates?.[0]?.content?.parts || []).map((p: any) => p.text || "").join("");
    if (!text) return null;
    const cleaned = text.replace(/^```(?:json)?\s*|\s*```$/g, "").trim();
    return JSON.parse(cleaned) as T;
  } catch {
    return null;
  }
}
