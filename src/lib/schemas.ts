import { z } from "zod";

export const MIN_CODE_LENGTH = 10;
export const MAX_CODE_LENGTH = 15_000;
export const RAW_GITHUB_PREFIX = "https://raw.githubusercontent.com/";
export const SAFE_GITHUB_SEGMENT_REGEX = /^[a-zA-Z0-9._-]+$/;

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

/**
 * Parses and validates an HTTPS GitHub repository URL (`https://github.com/{owner}/{repo}`)
 * to prevent SSRF or path-traversal attacks.
 */
export function parseGithubRepoUrl(
  value: string
): { owner: string; repo: string } | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return null;
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (
    parsed.protocol !== "https:" ||
    parsed.hostname !== "github.com" ||
    parsed.port !== "" ||
    parsed.username !== "" ||
    parsed.password !== "" ||
    parsed.search !== "" ||
    parsed.hash !== ""
  ) {
    return null;
  }

  const segments = parsed.pathname.replace(/\/+$/, "").split("/").filter(Boolean);
  if (segments.length !== 2) {
    return null;
  }

  const owner = segments[0] ?? "";
  const rawRepo = segments[1] ?? "";
  const repo = rawRepo.endsWith(".git") ? rawRepo.slice(0, -4) : rawRepo;

  if (
    owner === "." ||
    owner === ".." ||
    repo === "." ||
    repo === ".." ||
    !SAFE_GITHUB_SEGMENT_REGEX.test(owner) ||
    !SAFE_GITHUB_SEGMENT_REGEX.test(repo)
  ) {
    return null;
  }

  return { owner, repo };
}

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

export type GithubFilesRequest = z.infer<typeof GithubFilesRequestSchema>;

export const GithubFilesResponseSchema = z.object({
  owner: z.string().min(1),
  repo: z.string().min(1),
  branch: z.string().min(1),
  files: z.array(z.string()),
});

export type GithubFilesResponse = z.infer<typeof GithubFilesResponseSchema>;

/**
 * Infers a supported audit language from a file path extension.
 */
export function inferLanguageFromFilename(filePath: string): SupportedLanguage {
  const lower = filePath.toLowerCase();
  if (lower.endsWith(".ts") || lower.endsWith(".tsx")) {
    return "typescript";
  }
  if (lower.endsWith(".js") || lower.endsWith(".jsx")) {
    return "javascript";
  }
  if (lower.endsWith(".py")) {
    return "python";
  }
  if (lower.endsWith(".html") || lower.endsWith(".htm")) {
    return "html";
  }
  return "auto";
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
