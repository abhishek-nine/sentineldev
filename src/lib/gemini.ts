import { GoogleGenAI } from "@google/genai";
import {
  DEFAULT_GEMINI_MODEL,
  DEFAULT_GEMINI_TIMEOUT_MS,
  MAX_AUDIT_ATTEMPTS,
} from "@/lib/constants";
import {
  AUDIT_RESPONSE_JSON_SCHEMA,
  SENTINELDEV_SYSTEM_INSTRUCTION,
  buildAuditPrompt,
} from "@/lib/gemini-prompt";
import { AuditResponseSchema } from "@/lib/schemas";
import type {
  AnalyzeCodeOptions,
  AuditResponse,
  GeminiAuditErrorCode,
} from "@/types/audit";

export type { AnalyzeCodeOptions, GeminiAuditErrorCode };

/**
 * Typed error thrown when the Gemini audit pipeline fails.
 */
export class GeminiAuditError extends Error {
  readonly code: GeminiAuditErrorCode;

  constructor(message: string, code: GeminiAuditErrorCode) {
    super(message);
    this.name = "GeminiAuditError";
    this.code = code;
  }
}

function isAbortError(error: unknown): boolean {
  if (error instanceof GeminiAuditError && error.code === "TIMEOUT") {
    return true;
  }
  if (error instanceof Error) {
    return (
      error.name === "AbortError" ||
      error.message.toLowerCase().includes("aborted") ||
      error.message.toLowerCase().includes("timed out")
    );
  }
  return false;
}

async function executeSingleAuditAttempt(
  ai: GoogleGenAI,
  model: string,
  prompt: string,
  timeoutMs: number
): Promise<AuditResponse> {
  const controller = new AbortController();
  let timeoutId: ReturnType<typeof setTimeout> | undefined;

  const timeoutPromise = new Promise<never>((_, reject) => {
    timeoutId = setTimeout(() => {
      controller.abort();
      reject(
        new GeminiAuditError(
          "AI audit request timed out. Please try again.",
          "TIMEOUT"
        )
      );
    }, timeoutMs);
  });

  try {
    const generatePromise = ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        abortSignal: controller.signal,
        systemInstruction: SENTINELDEV_SYSTEM_INSTRUCTION,
        temperature: 0.1,
        responseMimeType: "application/json",
        responseSchema: AUDIT_RESPONSE_JSON_SCHEMA,
      },
    });

    const response = await Promise.race([generatePromise, timeoutPromise]);
    const rawText = response.text?.trim();

    if (!rawText) {
      throw new GeminiAuditError(
        "Gemini returned an empty response.",
        "INVALID_RESPONSE"
      );
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(rawText);
    } catch {
      throw new GeminiAuditError(
        "Gemini returned invalid JSON output.",
        "INVALID_RESPONSE"
      );
    }

    const validated = AuditResponseSchema.safeParse(parsed);
    if (!validated.success) {
      throw new GeminiAuditError(
        "Gemini output did not match the expected audit schema.",
        "INVALID_RESPONSE"
      );
    }

    return validated.data;
  } catch (error: unknown) {
    if (error instanceof GeminiAuditError) {
      throw error;
    }
    if (isAbortError(error)) {
      throw new GeminiAuditError(
        "AI audit request timed out. Please try again.",
        "TIMEOUT"
      );
    }
    throw new GeminiAuditError(
      "Failed to complete AI code audit. Please try again later.",
      "API_ERROR"
    );
  } finally {
    if (timeoutId !== undefined) {
      clearTimeout(timeoutId);
    }
  }
}

/**
 * Audits source code using Gemini Structured JSON Output and validates the
 * response strictly against `AuditResponseSchema`. Retries once automatically
 * on transient API errors or malformed JSON responses.
 */
export async function analyzeCodeWithGemini(
  options: AnalyzeCodeOptions
): Promise<AuditResponse> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new GeminiAuditError(
      "Server configuration error: GEMINI_API_KEY is missing.",
      "MISSING_API_KEY"
    );
  }

  const model = process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL;
  const timeoutMs = options.timeoutMs ?? DEFAULT_GEMINI_TIMEOUT_MS;
  const prompt = buildAuditPrompt(
    options.code,
    options.language,
    options.testFramework
  );
  const ai = new GoogleGenAI({ apiKey });

  let lastError: GeminiAuditError | undefined;

  for (let attempt = 1; attempt <= MAX_AUDIT_ATTEMPTS; attempt += 1) {
    try {
      return await executeSingleAuditAttempt(ai, model, prompt, timeoutMs);
    } catch (error: unknown) {
      const auditError =
        error instanceof GeminiAuditError
          ? error
          : new GeminiAuditError(
              "Failed to complete AI code audit. Please try again later.",
              "API_ERROR"
            );

      lastError = auditError;
      const shouldRetry =
        attempt < MAX_AUDIT_ATTEMPTS &&
        (auditError.code === "API_ERROR" ||
          auditError.code === "INVALID_RESPONSE");

      if (!shouldRetry) {
        throw auditError;
      }
    }
  }

  throw (
    lastError ??
    new GeminiAuditError(
      "Failed to complete AI code audit. Please try again later.",
      "API_ERROR"
    )
  );
}
