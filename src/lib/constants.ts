import type {
  SeverityLevel,
  SupportedLanguage,
  SupportedTestFramework,
} from "@/types/audit";

export const MIN_CODE_LENGTH = 10;
export const MAX_CODE_LENGTH = 15_000;
export const NEAR_LIMIT_CHARS = 13_000;
export const MAX_VISIBLE_GUTTER_LINES = 14;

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

export const LANGUAGE_LABELS: Record<SupportedLanguage, string> = {
  auto: "Auto-detect",
  typescript: "TypeScript",
  javascript: "JavaScript",
  python: "Python",
  html: "HTML",
};

export const FRAMEWORK_LABELS: Record<SupportedTestFramework, string> = {
  vitest: "Vitest",
  jest: "Jest",
  pytest: "Pytest",
};

export const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite";
export const DEFAULT_GEMINI_TIMEOUT_MS = 55_000;
export const MAX_AUDIT_ATTEMPTS = 2;

export const GITHUB_FETCH_TIMEOUT_MS = 5_000;
export const GITHUB_API_TIMEOUT_MS = 5_000;
export const UTF8_MAX_BYTES_PER_CHAR = 4;
export const MAX_TREE_FILES = 150;

export const AUDITABLE_EXTENSIONS = [
  ".ts",
  ".tsx",
  ".js",
  ".jsx",
  ".py",
  ".html",
  ".css",
  ".sql",
] as const;

export const REPO_TREE_CACHE_TTL_MS = 60_000;
export const REPO_TREE_CACHE_MAX_ENTRIES = 50;

export const DEFAULT_RATE_LIMIT_MAX_REQUESTS = 20;
export const DEFAULT_RATE_LIMIT_WINDOW_MS = 60_000;
export const RATE_LIMIT_PRUNE_THRESHOLD = 500;
export const SECONDS_PER_MS = 1_000;

export const LOADING_STEP_INTERVAL_MS = 1_800;
export const COPY_FEEDBACK_DURATION_MS = 2_000;
export const DESCRIPTION_COLLAPSE_THRESHOLD = 160;
export const SCORE_RING_RADIUS = 26;
export const STRONG_SCORE_THRESHOLD = 85;
export const MODERATE_SCORE_THRESHOLD = 60;
export const DESKTOP_BREAKPOINT_PX = 1024;

export const LOADING_STEPS = [
  "Scanning for security issues...",
  "Checking accessibility...",
  "Generating fixes and tests...",
] as const;

export const SEVERITY_ORDER: readonly SeverityLevel[] = [
  "critical",
  "high",
  "medium",
  "low",
];

export const SEVERITY_STYLES: Record<SeverityLevel, string> = {
  critical: "border-rose-400/70 bg-rose-950/70 text-rose-100",
  high: "border-orange-400/70 bg-orange-950/70 text-orange-100",
  medium: "border-amber-400/70 bg-amber-950/70 text-amber-100",
  low: "border-sky-400/70 bg-sky-950/70 text-sky-100",
};
