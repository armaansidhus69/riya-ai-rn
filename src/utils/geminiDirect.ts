import { createRequestId, logger } from "./logger";
import type { RayiPersonalityMode } from "../types";

export async function fetchGeminiModels(apiKey: string): Promise<string[]> {
  const cleanKey = apiKey.trim();
  if (!cleanKey) throw new Error("Enter an API key first.");

  const requestId = createRequestId();
  const startedAt = Date.now();
  const res = await fetch("https://generativelanguage.googleapis.com/v1beta/models", {
    headers: { "x-goog-api-key": cleanKey },
  });
  const data = await res.json();
  const durationMs = Date.now() - startedAt;

  if (!res.ok || data?.error) {
    const msg = data?.error?.message || `HTTP ${res.status}`;
    logger.warn("gemini.fetch_models_failed", { status: res.status }, { requestId, durationMs });
    throw new Error(msg);
  }

  const models: string[] = (data.models || [])
    .filter((m: any) => Array.isArray(m.supportedGenerationMethods) && m.supportedGenerationMethods.includes("generateContent"))
    .map((m: any) => String(m.name || "").replace(/^models\//, ""))
    .filter(Boolean);

  logger.info("gemini.fetch_models_ok", { count: models.length }, { requestId, durationMs });
  return models;
}

export async function chatWithGeminiDirect(params: {
  apiKey: string;
  model: string;
  message: string;
  history: { role: string; text: string }[];
  memories: { key?: string; value?: string }[];
  personalityMode: RayiPersonalityMode;
  mood: string;
  requestId: string;
}): Promise<{ reply: string; intent: "CHAT" }> {
  const startedAt = Date.now();
  const memContext =
    params.memories.length > 0
      ? `\nUser memories:\n${params.memories.map((m) => `- ${m.key}: ${m.value}`).join("\n")}`
      : "";

  const systemText = `You are Riya, a warm, sharp personal AI assistant. Personality mode: ${params.personalityMode}. User mood: ${params.mood}. Mirror the user's language (English, Hinglish, or Punjabi). Keep replies concise and helpful.${memContext}`;

  const contents = [
    ...params.history.slice(-10).map((h) => ({
      role: h.role === "user" ? "user" : "model",
      parts: [{ text: h.text }],
    })),
    { role: "user", parts: [{ text: params.message }] },
  ];

  const modelId = encodeURIComponent(params.model || "gemini-2.5-flash");
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${modelId}:generateContent`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": params.apiKey.trim(),
      },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemText }] },
        contents,
      }),
    }
  );

  const data = await res.json();
  const durationMs = Date.now() - startedAt;

  if (!res.ok || data?.error) {
    const msg = data?.error?.message || `Gemini API Error (${res.status})`;
    logger.warn("gemini.direct_chat_failed", { status: res.status, model: params.model }, { requestId: params.requestId, durationMs });
    throw new Error(msg);
  }

  const reply =
    data?.candidates?.[0]?.content?.parts?.map((p: any) => p.text || "").join("").trim() ||
    "No response generated.";

  logger.info("gemini.direct_chat_ok", { model: params.model }, { requestId: params.requestId, durationMs });
  return { reply, intent: "CHAT" };
}
