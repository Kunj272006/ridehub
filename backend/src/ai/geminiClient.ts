import { GoogleGenAI } from "@google/genai";
import pino from "pino";
import { config } from "../config.js";

const logger = pino({ name: "gemini-client" });

export class AiUnavailableError extends Error {
  public readonly statusCode = 503;
  public readonly code = "AI_UNAVAILABLE";
  constructor(message = "AI service is currently unavailable. Please configure GEMINI_API_KEY or retry later.") {
    super(message);
  }
}

let cachedClient: GoogleGenAI | null = null;

function getClient(): GoogleGenAI {
  if (!config.geminiApiKey || config.geminiApiKey === "your_gemini_api_key_here") {
    throw new AiUnavailableError(
      "AI assistant and recommendations are unavailable because GEMINI_API_KEY is not configured."
    );
  }
  if (!cachedClient) {
    cachedClient = new GoogleGenAI({ apiKey: config.geminiApiKey });
  }
  return cachedClient;
}

export function isAiConfigured(): boolean {
  return Boolean(config.geminiApiKey && config.geminiApiKey !== "your_gemini_api_key_here");
}

interface CallGeminiOptions {
  prompt: string;
  systemInstruction?: string;
  images?: Array<{ buffer: Buffer; mimeType: string }>;
  temperature?: number;
}

async function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeoutPromise = new Promise<never>((_resolve, reject) => {
    timer = setTimeout(() => reject(new AiUnavailableError("AI request timed out.")), timeoutMs);
  });
  try {
    return await Promise.race([promise, timeoutPromise]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export async function callGeminiJson<T>(options: CallGeminiOptions): Promise<{ data: T; model: string }> {
  const client = getClient();

  const contents: Array<string | { inlineData: { data: string; mimeType: string } }> = [options.prompt];
  if (options.images && options.images.length > 0) {
    for (const img of options.images) {
      contents.push({
        inlineData: {
          data: img.buffer.toString("base64"),
          mimeType: img.mimeType,
        },
      });
    }
  }

  try {
    const response = await withTimeout(
      client.models.generateContent({
        model: config.geminiModel,
        contents,
        config: {
          systemInstruction: options.systemInstruction,
          temperature: options.temperature ?? 0.1,
          responseMimeType: "application/json",
        },
      }),
      config.aiTimeoutMs
    );

    const text = (response.text || "").trim();
    if (!text) {
      throw new AiUnavailableError("AI provider returned an empty response.");
    }
    return {
      data: JSON.parse(text) as T,
      model: config.geminiModel,
    };
  } catch (err: unknown) {
    if (err instanceof AiUnavailableError) throw err;
    const msg = err instanceof Error ? err.message : "AI provider request failed";
    logger.error({ err: msg }, "Gemini JSON generation failed");
    throw new AiUnavailableError("AI provider failed to respond. Please try again later.");
  }
}

export async function* streamGeminiAssistant(
  prompt: string,
  history: Array<{ role: string; text: string }> = [],
  systemInstruction: string
): AsyncGenerator<string> {
  const client = getClient();

  const formattedHistory = history
    .slice(-10)
    .map((h) => `${h.role === "assistant" ? "Assistant" : "User"}: ${h.text}`)
    .join("\n");

  const fullPrompt = formattedHistory ? `${formattedHistory}\nUser: ${prompt}` : prompt;

  try {
    const responseStream = await withTimeout(
      client.models.generateContentStream({
        model: config.geminiModel,
        contents: [fullPrompt],
        config: {
          systemInstruction,
          temperature: 0.2,
        },
      }),
      config.aiTimeoutMs
    );

    for await (const chunk of responseStream) {
      if (chunk.text) {
        yield chunk.text;
      }
    }
  } catch (err: unknown) {
    if (err instanceof AiUnavailableError) throw err;
    const msg = err instanceof Error ? err.message : "Streaming failed";
    logger.error({ err: msg }, "Gemini assistant streaming failed");
    throw new AiUnavailableError("AI assistant could not complete the response.");
  }
}
