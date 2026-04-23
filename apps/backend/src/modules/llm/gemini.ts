/**
 * Multi-tier Gemini router. Every call has a primary model, a fallback model,
 * and exponential retry. The math never touches this file — only
 * classification, reasoning, translation, and codegen.
 */
import { VertexAI } from "@google-cloud/vertexai";
import { config } from "../../config.js";
import { logger } from "../../lib/logger.js";
import { UpstreamError } from "../../lib/errors.js";

export type Tier = "pro" | "flash" | "flash-lite";

const vertex = new VertexAI({ project: config.GCP_PROJECT_ID, location: config.VERTEX_LOCATION });

const modelFor = (tier: Tier): string => {
  switch (tier) {
    case "pro":
      return config.GEMINI_MODEL_PRO;
    case "flash":
      return config.GEMINI_MODEL_FLASH;
    case "flash-lite":
      return config.GEMINI_MODEL_FLASH_LITE;
  }
};

const fallbackFor = (tier: Tier): Tier | null => {
  switch (tier) {
    case "pro":
      return "flash";
    case "flash":
      return "flash-lite";
    case "flash-lite":
      return null;
  }
};

export interface GenerateOptions {
  tier: Tier;
  prompt: string;
  systemInstruction?: string;
  temperature?: number;
  maxOutputTokens?: number;
  json?: boolean; // enforce JSON response via responseMimeType
  /** Max retry attempts on the primary tier before falling back. */
  retries?: number;
}

export interface GenerateResult<T = string> {
  tier: Tier;
  text: string;
  parsed?: T;
  latencyMs: number;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function generate<T = unknown>(opts: GenerateOptions): Promise<GenerateResult<T>> {
  const attempts = opts.retries ?? 2;
  let lastError: unknown;
  for (let i = 0; i <= attempts; i++) {
    try {
      return await invoke<T>(opts.tier, opts);
    } catch (err) {
      lastError = err;
      logger.warn({ err, tier: opts.tier, attempt: i }, "gemini primary failed");
      if (i < attempts) await sleep(150 * 2 ** i);
    }
  }
  const fb = fallbackFor(opts.tier);
  if (fb) {
    logger.warn({ from: opts.tier, to: fb }, "gemini falling back");
    try {
      return await invoke<T>(fb, opts);
    } catch (err) {
      lastError = err;
    }
  }
  throw new UpstreamError("gemini", lastError);
}

async function invoke<T>(tier: Tier, opts: GenerateOptions): Promise<GenerateResult<T>> {
  const start = performance.now();
  const model = vertex.getGenerativeModel({
    model: modelFor(tier),
    systemInstruction: opts.systemInstruction,
    generationConfig: {
      temperature: opts.temperature ?? 0.2,
      maxOutputTokens: opts.maxOutputTokens ?? 2048,
      responseMimeType: opts.json ? "application/json" : undefined,
    },
  });
  const resp = await model.generateContent(opts.prompt);
  const text = resp.response.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
  const latencyMs = performance.now() - start;
  const parsed = opts.json && text ? (safeJson<T>(text) as T) : undefined;
  return { tier, text, parsed, latencyMs };
}

function safeJson<T>(text: string): T | undefined {
  try {
    return JSON.parse(text) as T;
  } catch {
    const m = text.match(/\{[\s\S]*\}|\[[\s\S]*\]/);
    if (m) {
      try {
        return JSON.parse(m[0]) as T;
      } catch {
        return undefined;
      }
    }
    return undefined;
  }
}
