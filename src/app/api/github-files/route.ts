import { NextResponse } from "next/server";
import {
  getCachedGithubTree,
  setCachedGithubTree,
} from "@/lib/github-cache";
import { checkGithubFilesRateLimit, getClientIp } from "@/lib/rate-limit";
import {
  GithubFilesRequestSchema,
  parseGithubRepoUrl,
  type GithubFilesResponse,
} from "@/lib/schemas";

export const maxDuration = 30;

const GITHUB_API_TIMEOUT_MS = 5_000;
const MAX_TREE_FILES = 150;

const AUDITABLE_EXTENSIONS = [
  ".ts",
  ".tsx",
  ".js",
  ".jsx",
  ".py",
  ".html",
  ".css",
  ".sql",
] as const;

interface GithubRepoMetadata {
  default_branch?: unknown;
}

interface GithubTreeEntry {
  path?: unknown;
  type?: unknown;
}

interface GithubTreeResponse {
  tree?: unknown;
}

class GithubApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "GithubApiError";
    this.status = status;
  }
}

function isAuditableFilePath(filePath: string): boolean {
  const segments = filePath.split("/");
  if (
    segments.includes("node_modules") ||
    segments.includes(".next") ||
    segments[segments.length - 1] === "package-lock.json"
  ) {
    return false;
  }

  const lower = filePath.toLowerCase();
  return AUDITABLE_EXTENSIONS.some((ext) => lower.endsWith(ext));
}

async function fetchGithubJson<T>(url: string): Promise<T> {
  const controller = new AbortController();
  const timeoutId = setTimeout(
    () => controller.abort(),
    GITHUB_API_TIMEOUT_MS
  );

  try {
    const response = await fetch(url, {
      method: "GET",
      redirect: "error",
      signal: controller.signal,
      headers: {
        Accept: "application/vnd.github+json",
        "User-Agent": "SentinelDev",
      },
    });

    if (response.status === 404) {
      throw new GithubApiError(
        "GitHub repository or branch was not found, or the repository is private.",
        404
      );
    }

    if (response.status === 403 || response.status === 429) {
      throw new GithubApiError(
        "GitHub API rate limit exceeded. Please try again later or paste code directly.",
        response.status
      );
    }

    if (!response.ok) {
      throw new GithubApiError(
        `GitHub API request failed (HTTP ${response.status}).`,
        502
      );
    }

    return (await response.json()) as T;
  } catch (error: unknown) {
    if (error instanceof GithubApiError) {
      throw error;
    }
    if (error instanceof Error && error.name === "AbortError") {
      throw new GithubApiError(
        "GitHub API request timed out after 5 seconds.",
        504
      );
    }
    throw new GithubApiError(
      "Unable to reach the GitHub API for this repository.",
      502
    );
  } finally {
    clearTimeout(timeoutId);
  }
}

/**
 * POST /api/github-files
 * Fetches auditable source file paths from a public GitHub repository's
 * default branch tree.
 */
export async function POST(request: Request): Promise<NextResponse> {
  const rateLimit = checkGithubFilesRateLimit(getClientIp(request));
  if (!rateLimit.allowed) {
    return NextResponse.json(
      {
        error:
          "Rate limit exceeded. Maximum 20 repository lookups per minute allowed.",
      },
      {
        status: 429,
        headers: {
          "Retry-After": String(rateLimit.retryAfterSeconds),
          "X-RateLimit-Limit": String(rateLimit.limit),
          "X-RateLimit-Remaining": String(rateLimit.remaining),
        },
      }
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const parsedRequest = GithubFilesRequestSchema.safeParse(rawBody);
  if (!parsedRequest.success) {
    return NextResponse.json(
      {
        error: "Invalid GitHub repository URL.",
        details: parsedRequest.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  const repoParts = parseGithubRepoUrl(parsedRequest.data.repoUrl);
  if (!repoParts) {
    return NextResponse.json(
      { error: "Invalid GitHub repository URL." },
      { status: 400 }
    );
  }

  const { owner, repo } = repoParts;

  const cachedTree = getCachedGithubTree(owner, repo);
  if (cachedTree) {
    return NextResponse.json(cachedTree, { status: 200 });
  }

  try {
    const repoMetadata = await fetchGithubJson<GithubRepoMetadata>(
      `https://api.github.com/repos/${owner}/${repo}`
    );

    const defaultBranch =
      typeof repoMetadata.default_branch === "string"
        ? repoMetadata.default_branch.trim()
        : "";

    if (!defaultBranch) {
      return NextResponse.json(
        { error: "Could not determine the repository's default branch." },
        { status: 502 }
      );
    }

    const treePayload = await fetchGithubJson<GithubTreeResponse>(
      `https://api.github.com/repos/${owner}/${repo}/git/trees/${encodeURIComponent(
        defaultBranch
      )}?recursive=1`
    );

    const rawEntries = Array.isArray(treePayload.tree)
      ? (treePayload.tree as GithubTreeEntry[])
      : [];

    const files: string[] = [];
    for (const entry of rawEntries) {
      if (entry.type === "blob" && typeof entry.path === "string") {
        if (isAuditableFilePath(entry.path)) {
          files.push(entry.path);
          if (files.length >= MAX_TREE_FILES) {
            break;
          }
        }
      }
    }

    const resultPayload: GithubFilesResponse = {
      owner,
      repo,
      branch: defaultBranch,
      files,
    };
    setCachedGithubTree(owner, repo, resultPayload);

    return NextResponse.json(resultPayload, { status: 200 });
  } catch (error: unknown) {
    if (error instanceof GithubApiError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status }
      );
    }
    return NextResponse.json(
      { error: "Unexpected error while fetching repository files." },
      { status: 500 }
    );
  }
}
