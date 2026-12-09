import { z } from "zod";
import {
  MAX_CODE_LENGTH,
  MIN_CODE_LENGTH,
  RAW_GITHUB_PREFIX,
  SAFE_GITHUB_SEGMENT_REGEX,
  SUPPORTED_LANGUAGES,
  SUPPORTED_TEST_FRAMEWORKS,
} from "@/lib/constants";
import {
  inferLanguageFromFilename,
  isSafeRawGithubUrl,
  parseGithubRepoUrl,
} from "@/lib/github-url";
import type {
  AccessibilityIssue,
  AuditRequest,
  AuditResponse,
  GithubFilesRequest,
  GithubFilesResponse,
  SecurityIssue,
  SupportedLanguage,
  SupportedTestFramework,
  UnitTestSuite,
} from "@/types/audit";

export {
  MAX_CODE_LENGTH,
  MIN_CODE_LENGTH,
  RAW_GITHUB_PREFIX,
  SAFE_GITHUB_SEGMENT_REGEX,
  SUPPORTED_LANGUAGES,
  SUPPORTED_TEST_FRAMEWORKS,
  inferLanguageFromFilename,
  isSafeRawGithubUrl,
  parseGithubRepoUrl,
};

export type {
  AccessibilityIssue,
  AuditRequest,
  AuditResponse,
  GithubFilesRequest,
  GithubFilesResponse,
  SecurityIssue,
  SupportedLanguage,
  SupportedTestFramework,
  UnitTestSuite,
};

/**
 * Validates incoming requests to `/api/github-files`.
 */
export const GithubFilesRequestSchema = z.object({
  repoUrl: z
    .string({ error: "Repository URL must be a string." })
    .trim()
    .min(1, "Repository URL is required.")
    .refine((value) => parseGithubRepoUrl(value) !== null, {
      message:
        "Repository URL must strictly match https://github.com/{owner}/{repo}.",
    }),
});

/**
 * Validates structured responses returned by `/api/github-files`.
 */
export const GithubFilesResponseSchema = z.object({
  owner: z.string().min(1),
  repo: z.string().min(1),
  branch: z.string().min(1),
  files: z.array(z.string()),
});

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

/**
 * Validates individual security vulnerability entries.
 */
export const SecurityIssueSchema = z.object({
  severity: z.enum(["critical", "high", "medium", "low"]),
  cweId: z.string().min(1).optional(),
  line: z.number().int().min(0).nullable(),
  title: z.string().min(1),
  description: z.string().min(1),
  fix: z.string().min(1),
});

/**
 * Validates individual WCAG 2.1 AA accessibility findings.
 */
export const AccessibilityIssueSchema = z.object({
  wcagRule: z.string().min(1),
  severity: z.enum(["high", "medium", "low"]),
  description: z.string().min(1),
  fix: z.string().min(1),
});

/**
 * Validates generated unit test suite payloads.
 */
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
