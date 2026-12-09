import { z } from "zod";

export const MIN_CODE_LENGTH = 10;
export const MAX_CODE_LENGTH = 15_000;
export const RAW_GITHUB_PREFIX = "https://raw.githubusercontent.com/";

export const SUPPORTED_LANGUAGES = [
  "typescript",
  "javascript",
  "python",
  "html",
  "auto",
] as const;

export const SUPPORTED_TEST_FRAMEWORKS = [
  "vitest",
  "jest",
  "pytest",
] as const;

export type SupportedLanguage = (typeof SUPPORTED_LANGUAGES)[number];
export type SupportedTestFramework = (typeof SUPPORTED_TEST_FRAMEWORKS)[number];

/**
 * Validates that a URL is an HTTPS raw GitHub content URL to prevent SSRF attacks.
 */
export function isSafeRawGithubUrl(value: string): boolean {
  if (!value.startsWith(RAW_GITHUB_PREFIX)) {
    return false;
  }

  try {
    const parsed = new URL(value);
    return (
      parsed.protocol === "https:" &&
      parsed.hostname === "raw.githubusercontent.com" &&
      parsed.port === "" &&
      parsed.username === "" &&
      parsed.password === "" &&
      parsed.pathname.length > 1
    );
  } catch {
    return false;
  }
}

function emptyStringToUndefined(value: unknown): unknown {
  if (typeof value === "string" && value.trim() === "") {
    return undefined;
  }
  return value;
}

const TrimmedCodeSchema = z.preprocess(
  emptyStringToUndefined,
  z
    .string({ error: "Code must be a string." })
    .trim()
    .min(
      MIN_CODE_LENGTH,
      `Code must be at least ${MIN_CODE_LENGTH} characters long.`
    )
    .max(
      MAX_CODE_LENGTH,
      `Code must not exceed ${MAX_CODE_LENGTH.toLocaleString()} characters.`
    )
    .optional()
);

const SafeGithubUrlSchema = z.preprocess(
  emptyStringToUndefined,
  z
    .string({ error: "GitHub URL must be a string." })
    .trim()
    .refine(isSafeRawGithubUrl, {
      message: `GitHub URL must strictly start with ${RAW_GITHUB_PREFIX}`,
    })
    .optional()
);

/**
 * Validates incoming code audit requests.
 * Requires at least one of `code` or `githubUrl`.
 */
export const AuditRequestSchema = z
  .object({
    code: TrimmedCodeSchema,
    githubUrl: SafeGithubUrlSchema,
    language: z.enum(SUPPORTED_LANGUAGES).default("auto"),
    testFramework: z.enum(SUPPORTED_TEST_FRAMEWORKS).default("vitest"),
  })
  .superRefine((data, ctx) => {
    if (!data.code && !data.githubUrl) {
      ctx.addIssue({
        code: "custom",
        path: ["code"],
        message: "Provide either a code snippet or a raw GitHub URL.",
      });
    }
  });

export type AuditRequest = z.infer<typeof AuditRequestSchema>;

export const SecurityIssueSchema = z.object({
  severity: z.enum(["critical", "high", "medium", "low"]),
  cweId: z.string().min(1).optional(),
  line: z.number().int().min(0).nullable(),
  title: z.string().min(1),
  description: z.string().min(1),
  fix: z.string().min(1),
});

export const AccessibilityIssueSchema = z.object({
  wcagRule: z.string().min(1),
  severity: z.enum(["high", "medium", "low"]),
  description: z.string().min(1),
  fix: z.string().min(1),
});

export const UnitTestSuiteSchema = z.object({
  framework: z.string().min(1),
  filename: z.string().min(1),
  code: z.string().min(1),
});

/**
 * Validates the structured JSON audit output returned by Gemini.
 */
export const AuditResponseSchema = z.object({
  summary: z.string().min(1),
  overallScore: z.number().min(0).max(100),
  securityIssues: z.array(SecurityIssueSchema),
  accessibilityIssues: z.array(AccessibilityIssueSchema),
  patchedCode: z.string(),
  unitTests: UnitTestSuiteSchema,
});

export type SecurityIssue = z.infer<typeof SecurityIssueSchema>;
export type AccessibilityIssue = z.infer<typeof AccessibilityIssueSchema>;
export type UnitTestSuite = z.infer<typeof UnitTestSuiteSchema>;
export type AuditResponse = z.infer<typeof AuditResponseSchema>;
