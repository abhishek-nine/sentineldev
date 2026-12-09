import { NextResponse } from "next/server";
import {
  GITHUB_FETCH_TIMEOUT_MS,
  MAX_CODE_LENGTH,
  MIN_CODE_LENGTH,
  UTF8_MAX_BYTES_PER_CHAR,
} from "@/lib/constants";
import { analyzeCodeWithGemini, GeminiAuditError } from "@/lib/gemini";
import { checkAuditRateLimit, getClientIp } from "@/lib/rate-limit";
import { AuditRequestSchema, isSafeRawGithubUrl } from "@/lib/schemas";

export const maxDuration = 60;

class GithubFetchError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "GithubFetchError";
  }
}

/**
 * Safely fetches raw code from `https://raw.githubusercontent.com/` with a
 * strict 5-second timeout, redirect blocking, and 15,000-character size limit.
 */
async function fetchSafeGithubCode(githubUrl: string): Promise<string> {
  if (!isSafeRawGithubUrl(githubUrl)) {
    throw new GithubFetchError("Invalid or disallowed GitHub raw URL.");
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(
    () => controller.abort(),
    GITHUB_FETCH_TIMEOUT_MS
  );

  try {
    const response = await fetch(githubUrl, {
      method: "GET",
      redirect: "error",
      signal: controller.signal,
      headers: {
        Accept: "text/plain",
      },
    });

    if (!response.ok) {
      throw new GithubFetchError(
        `Failed to fetch GitHub file (HTTP ${response.status}).`
      );
    }

    const contentLengthHeader = response.headers.get("content-length");
    if (contentLengthHeader) {
      const contentLength = Number.parseInt(contentLengthHeader, 10);
      if (
        Number.isFinite(contentLength) &&
        contentLength > MAX_CODE_LENGTH * UTF8_MAX_BYTES_PER_CHAR
      ) {
        throw new GithubFetchError(
          `Fetched file exceeds the ${MAX_CODE_LENGTH.toLocaleString()} character limit.`
        );
      }
    }

    const rawCode = (await response.text()).trim();

    if (rawCode.length < MIN_CODE_LENGTH) {
      throw new GithubFetchError(
        `Fetched file must contain at least ${MIN_CODE_LENGTH} characters.`
      );
    }

    if (rawCode.length > MAX_CODE_LENGTH) {
      throw new GithubFetchError(
        `Fetched file exceeds the ${MAX_CODE_LENGTH.toLocaleString()} character limit.`
      );
    }

    return rawCode;
  } catch (error: unknown) {
    if (error instanceof GithubFetchError) {
      throw error;
    }
    if (error instanceof Error && error.name === "AbortError") {
      throw new GithubFetchError(
        "Fetching code from GitHub timed out after 5 seconds."
      );
    }
    throw new GithubFetchError(
      "Unable to fetch code from the provided GitHub URL."
    );
  } finally {
    clearTimeout(timeoutId);
  }
}

/**
 * POST /api/audit
 * Validates an audit payload, optionally fetches safe raw GitHub content,
 * and returns a structured Gemini security/accessibility/test audit.
 */
export async function POST(request: Request): Promise<NextResponse> {
  const rateLimit = checkAuditRateLimit(getClientIp(request));
  if (!rateLimit.allowed) {
    return NextResponse.json(
      {
        error:
          "Rate limit exceeded. Maximum 20 audit requests per minute allowed.",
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

  const parsedRequest = AuditRequestSchema.safeParse(rawBody);
  if (!parsedRequest.success) {
    return NextResponse.json(
      {
        error: "Invalid request payload.",
        details: parsedRequest.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  const { code, githubUrl, language, testFramework } = parsedRequest.data;

  let codeToAnalyze = code;
  if (githubUrl) {
    try {
      codeToAnalyze = await fetchSafeGithubCode(githubUrl);
    } catch (error: unknown) {
      const message =
        error instanceof GithubFetchError
          ? error.message
          : "Unable to fetch code from GitHub URL.";
      return NextResponse.json({ error: message }, { status: 400 });
    }
  }

  if (!codeToAnalyze) {
    return NextResponse.json(
      { error: "No source code available to audit." },
      { status: 400 }
    );
  }

  try {
    const auditResult = await analyzeCodeWithGemini({
      code: codeToAnalyze,
      language,
      testFramework,
    });

    return NextResponse.json(auditResult, { status: 200 });
  } catch (error: unknown) {
    const message =
      error instanceof GeminiAuditError
        ? error.message
        : "An unexpected server error occurred while auditing the code.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
