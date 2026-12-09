import { GoogleGenAI, Type, type Schema } from "@google/genai";
import {
  AuditResponseSchema,
  type AuditResponse,
  type SupportedLanguage,
  type SupportedTestFramework,
} from "./schemas";

const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite";
const DEFAULT_GEMINI_TIMEOUT_MS = 55_000;

export type GeminiAuditErrorCode =
  | "MISSING_API_KEY"
  | "TIMEOUT"
  | "INVALID_RESPONSE"
  | "API_ERROR";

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

export interface AnalyzeCodeOptions {
  code: string;
  language: SupportedLanguage;
  testFramework: SupportedTestFramework;
  timeoutMs?: number;
}

const AUDIT_RESPONSE_JSON_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    summary: {
      type: Type.STRING,
      description:
        "Concise executive summary of code quality, security posture, and accessibility.",
    },
    overallScore: {
      type: Type.NUMBER,
      minimum: 0,
      maximum: 100,
      description: "Overall engineering quality score from 0 to 100.",
    },
    securityIssues: {
      type: Type.ARRAY,
      description: "List of security vulnerabilities or unsafe patterns found.",
      items: {
        type: Type.OBJECT,
        properties: {
          severity: {
            type: Type.STRING,
            enum: ["critical", "high", "medium", "low"],
          },
          line: {
            type: Type.INTEGER,
            nullable: true,
            description: "1-based line number if identifiable, otherwise null.",
          },
          title: { type: Type.STRING },
          description: { type: Type.STRING },
          fix: { type: Type.STRING },
        },
        required: ["severity", "line", "title", "description", "fix"],
      },
    },
    accessibilityIssues: {
      type: Type.ARRAY,
      description:
        "List of WCAG 2.1 AA accessibility violations found in UI/markup code.",
      items: {
        type: Type.OBJECT,
        properties: {
          wcagRule: { type: Type.STRING },
          severity: {
            type: Type.STRING,
            enum: ["high", "medium", "low"],
          },
          description: { type: Type.STRING },
          fix: { type: Type.STRING },
        },
        required: ["wcagRule", "severity", "description", "fix"],
      },
    },
    unitTests: {
      type: Type.OBJECT,
      description: "Generated unit test suite for the submitted code.",
      properties: {
        framework: { type: Type.STRING },
        filename: { type: Type.STRING },
        code: { type: Type.STRING },
      },
      required: ["framework", "filename", "code"],
    },
  },
  required: [
    "summary",
    "overallScore",
    "securityIssues",
    "accessibilityIssues",
    "unitTests",
  ],
};

function buildAuditPrompt(
  code: string,
  language: SupportedLanguage,
  testFramework: SupportedTestFramework
): string {
  return [
    `Analyze the following source code (language: ${language}) and produce a complete security, WCAG AA accessibility, and unit test audit.`,
    `Generate actionable, ready-to-run unit tests using the "${testFramework}" framework.`,
    "If no security or accessibility issues apply, return empty arrays for those fields.",
    "",
    "Source code:",
    "```",
    code,
    "```",
  ].join("\n");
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

/**
 * Audits source code using Gemini Structured JSON Output and validates the
 * response strictly against `AuditResponseSchema`.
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
    const ai = new GoogleGenAI({ apiKey });

    const generatePromise = ai.models.generateContent({
      model,
      contents: buildAuditPrompt(
        options.code,
        options.language,
        options.testFramework
      ),
      config: {
        abortSignal: controller.signal,
        systemInstruction:
          "You are SentinelDev, a principal application security engineer, WCAG 2.1 AA accessibility auditor, and test architect. Return accurate, concise, strictly structured JSON.",
        temperature: 0.2,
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
