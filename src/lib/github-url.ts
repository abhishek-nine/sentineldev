import {
  RAW_GITHUB_PREFIX,
  SAFE_GITHUB_SEGMENT_REGEX,
} from "@/lib/constants";
import type { SupportedLanguage } from "@/types/audit";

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
