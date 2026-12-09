import { DESKTOP_BREAKPOINT_PX } from "@/lib/constants";
import {
  AuditRequestSchema,
  AuditResponseSchema,
  GithubFilesResponseSchema,
  isSafeRawGithubUrl,
  parseGithubRepoUrl,
} from "@/lib/schemas";
import type {
  ApiErrorPayload,
  AuditInputMode,
  AuditRequest,
  AuditResponse,
  GithubFilesRequest,
  GithubFilesResponse,
  SupportedLanguage,
  SupportedTestFramework,
} from "@/types/audit";

type ClientCallResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string };

/**
 * Constructs a safe `raw.githubusercontent.com` URL for a selected repository file.
 */
export function buildRawGithubFileUrl(
  owner: string,
  repo: string,
  branch: string,
  filePath: string
): string {
  const encodedPath = filePath
    .split("/")
    .map((segment) => encodeURIComponent(segment))
    .join("/");
  return `https://raw.githubusercontent.com/${owner}/${repo}/${encodeURIComponent(
    branch
  )}/${encodedPath}`;
}

/**
 * Validates and resolves client form state into a strict `AuditRequest` payload.
 */
export function resolveAuditRequestPayload(params: {
  inputMode: AuditInputMode;
  code: string;
  githubUrl: string;
  repoContext: GithubFilesResponse | null;
  selectedFile: string;
  language: SupportedLanguage;
  testFramework: SupportedTestFramework;
}): ClientCallResult<AuditRequest> {
  let resolvedGithubUrl = params.githubUrl.trim();
  if (params.inputMode === "url") {
    if (params.repoContext && params.selectedFile) {
      resolvedGithubUrl = buildRawGithubFileUrl(
        params.repoContext.owner,
        params.repoContext.repo,
        params.repoContext.branch,
        params.selectedFile
      );
    } else if (
      resolvedGithubUrl &&
      !isSafeRawGithubUrl(resolvedGithubUrl) &&
      parseGithubRepoUrl(resolvedGithubUrl) !== null
    ) {
      return {
        ok: false,
        error:
          'Click "Fetch Files" to choose a file from this repository, or paste a raw.githubusercontent.com URL.',
      };
    }
  }

  const parsed = AuditRequestSchema.safeParse(
    params.inputMode === "code"
      ? {
          code: params.code,
          language: params.language,
          testFramework: params.testFramework,
        }
      : {
          githubUrl: resolvedGithubUrl,
          language: params.language,
          testFramework: params.testFramework,
        }
  );

  if (!parsed.success) {
    return {
      ok: false,
      error:
        parsed.error.issues[0]?.message ??
        "Please check your audit input fields.",
    };
  }

  return { ok: true, data: parsed.data };
}

/**
 * Smoothly scrolls to the results panel on tablet/mobile viewports while
 * honoring `prefers-reduced-motion`.
 */
export function scrollElementIntoViewOnMobile(
  element: HTMLElement | null
): void {
  if (
    typeof window === "undefined" ||
    window.innerWidth >= DESKTOP_BREAKPOINT_PX ||
    !element ||
    typeof element.scrollIntoView !== "function"
  ) {
    return;
  }

  const prefersReducedMotion =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  element.scrollIntoView({
    behavior: prefersReducedMotion ? "auto" : "smooth",
    block: "start",
  });
}

/**
 * Calls `POST /api/github-files` and validates the returned file tree.
 */
export async function requestGithubRepoFiles(
  requestBody: GithubFilesRequest
): Promise<ClientCallResult<GithubFilesResponse>> {
  try {
    const response = await fetch("/api/github-files", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(requestBody),
    });

    const payload: unknown = await response.json();
    if (!response.ok) {
      const errorBody = payload as ApiErrorPayload;
      return {
        ok: false,
        error:
          errorBody.error ||
          `Failed to load repository files (HTTP ${response.status}).`,
      };
    }

    const validatedTree = GithubFilesResponseSchema.safeParse(payload);
    if (!validatedTree.success) {
      return {
        ok: false,
        error: "Received an unexpected file list format.",
      };
    }

    return { ok: true, data: validatedTree.data };
  } catch {
    return {
      ok: false,
      error: "Network error while loading GitHub repository files.",
    };
  }
}

/**
 * Calls `POST /api/audit` and validates the returned structured audit response.
 */
export async function requestCodeAudit(
  requestBody: AuditRequest
): Promise<ClientCallResult<AuditResponse>> {
  try {
    const response = await fetch("/api/audit", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(requestBody),
    });

    const payload: unknown = await response.json();
    if (!response.ok) {
      const errorBody = payload as ApiErrorPayload;
      return {
        ok: false,
        error:
          errorBody.error || `Audit request failed (HTTP ${response.status}).`,
      };
    }

    const validatedResponse = AuditResponseSchema.safeParse(payload);
    if (!validatedResponse.success) {
      return {
        ok: false,
        error: "Received an unexpected audit response format.",
      };
    }

    return { ok: true, data: validatedResponse.data };
  } catch {
    return {
      ok: false,
      error: "Network error while contacting the audit service.",
    };
  }
}
