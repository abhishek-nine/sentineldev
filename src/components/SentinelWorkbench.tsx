"use client";

import { useRef, useState, type FormEvent } from "react";
import { AuditForm, type AuditInputMode } from "@/components/AuditForm";
import { AuditResults } from "@/components/AuditResults";
import {
  VULNERABLE_SAMPLE_CODE,
  VULNERABLE_SAMPLE_LANGUAGE,
} from "@/lib/sample-code";
import {
  AuditRequestSchema,
  AuditResponseSchema,
  GithubFilesRequestSchema,
  GithubFilesResponseSchema,
  inferLanguageFromFilename,
  isSafeRawGithubUrl,
  parseGithubRepoUrl,
  type AuditResponse,
  type GithubFilesResponse,
  type SupportedLanguage,
  type SupportedTestFramework,
} from "@/lib/schemas";

interface ApiErrorPayload {
  error?: string;
}

function buildRawGithubFileUrl(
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
 * Interactive SentinelDev workbench coordinating the segmented input panel,
 * GitHub repository file browser, client-side Zod validation, `/api/audit`
 * calls, responsive auto-scroll, and tabbed results.
 */
export function SentinelWorkbench() {
  const [inputMode, setInputMode] = useState<AuditInputMode>("code");
  const [code, setCode] = useState("");
  const [submittedCode, setSubmittedCode] = useState("");
  const [githubUrl, setGithubUrl] = useState("");
  const [repoContext, setRepoContext] = useState<GithubFilesResponse | null>(
    null
  );
  const [selectedFile, setSelectedFile] = useState("");
  const [isFetchingFiles, setIsFetchingFiles] = useState(false);
  const [language, setLanguage] = useState<SupportedLanguage>("auto");
  const [testFramework, setTestFramework] =
    useState<SupportedTestFramework>("vitest");
  const [isLoading, setIsLoading] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);
  const [result, setResult] = useState<AuditResponse | null>(null);

  const submitButtonRef = useRef<HTMLButtonElement | null>(null);
  const resultsContainerRef = useRef<HTMLDivElement | null>(null);

  function scrollToResultsOnCompactScreens() {
    if (typeof window === "undefined" || window.innerWidth >= 1024) {
      return;
    }
    const container = resultsContainerRef.current;
    if (!container || typeof container.scrollIntoView !== "function") {
      return;
    }
    const prefersReducedMotion =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    container.scrollIntoView({
      behavior: prefersReducedMotion ? "auto" : "smooth",
      block: "start",
    });
  }

  function handleInputModeChange(mode: AuditInputMode) {
    setInputMode(mode);
    setValidationError(null);
  }

  function handleGithubUrlChange(value: string) {
    setGithubUrl(value);
    if (repoContext) {
      setRepoContext(null);
      setSelectedFile("");
    }
    if (validationError) {
      setValidationError(null);
    }
  }

  function handleSelectRepoFile(filePath: string) {
    setSelectedFile(filePath);
    setLanguage(inferLanguageFromFilename(filePath));
    if (validationError) {
      setValidationError(null);
    }
  }

  function handleDropCodeFile(content: string, filename: string) {
    setInputMode("code");
    setCode(content);
    setLanguage(inferLanguageFromFilename(filename));
    setValidationError(null);
    setApiError(null);
  }

  async function handleFetchRepoFiles() {
    setValidationError(null);
    setApiError(null);

    const trimmed = githubUrl.trim();
    if (isSafeRawGithubUrl(trimmed)) {
      setValidationError(
        'Direct raw.githubusercontent.com URL detected — click "Audit Code" directly.'
      );
      return;
    }

    const parsedRepoReq = GithubFilesRequestSchema.safeParse({
      repoUrl: trimmed,
    });
    if (!parsedRepoReq.success) {
      const firstIssue = parsedRepoReq.error.issues[0];
      setValidationError(
        firstIssue?.message ?? "Please enter a valid GitHub repository URL."
      );
      return;
    }

    setIsFetchingFiles(true);
    try {
      const response = await fetch("/api/github-files", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(parsedRepoReq.data),
      });

      const payload: unknown = await response.json();
      if (!response.ok) {
        const errorBody = payload as ApiErrorPayload;
        setValidationError(
          errorBody.error ||
            `Failed to load repository files (HTTP ${response.status}).`
        );
        setRepoContext(null);
        setSelectedFile("");
        return;
      }

      const validatedTree = GithubFilesResponseSchema.safeParse(payload);
      if (!validatedTree.success) {
        setValidationError("Received an unexpected file list format.");
        setRepoContext(null);
        setSelectedFile("");
        return;
      }

      setRepoContext(validatedTree.data);
      const firstFile = validatedTree.data.files[0] ?? "";
      setSelectedFile(firstFile);
      if (firstFile) {
        setLanguage(inferLanguageFromFilename(firstFile));
      }
    } catch {
      setValidationError("Network error while loading GitHub repository files.");
      setRepoContext(null);
      setSelectedFile("");
    } finally {
      setIsFetchingFiles(false);
    }
  }

  function handleLoadSample() {
    setInputMode("code");
    setCode(VULNERABLE_SAMPLE_CODE);
    setLanguage(VULNERABLE_SAMPLE_LANGUAGE);
    setValidationError(null);
    setApiError(null);
  }

  function handleTrySampleFromEmptyState() {
    handleLoadSample();
    submitButtonRef.current?.focus();
  }

  function handleClear() {
    if (inputMode === "code") {
      setCode("");
    } else {
      setGithubUrl("");
      setRepoContext(null);
      setSelectedFile("");
    }
    setValidationError(null);
    setApiError(null);
  }

  async function runAudit() {
    setValidationError(null);
    setApiError(null);

    let resolvedGithubUrl = githubUrl.trim();
    if (inputMode === "url") {
      if (repoContext && selectedFile) {
        resolvedGithubUrl = buildRawGithubFileUrl(
          repoContext.owner,
          repoContext.repo,
          repoContext.branch,
          selectedFile
        );
      } else if (
        resolvedGithubUrl &&
        !isSafeRawGithubUrl(resolvedGithubUrl) &&
        parseGithubRepoUrl(resolvedGithubUrl) !== null
      ) {
        setValidationError(
          'Click "Fetch Files" to choose a file from this repository, or paste a raw.githubusercontent.com URL.'
        );
        return;
      }
    }

    const requestCandidate =
      inputMode === "code"
        ? { code, language, testFramework }
        : { githubUrl: resolvedGithubUrl, language, testFramework };

    const parsedRequest = AuditRequestSchema.safeParse(requestCandidate);

    if (!parsedRequest.success) {
      const firstIssue = parsedRequest.error.issues[0];
      setValidationError(
        firstIssue?.message ?? "Please check your audit input fields."
      );
      return;
    }

    setSubmittedCode(inputMode === "code" ? code : "");
    setIsLoading(true);
    try {
      const response = await fetch("/api/audit", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(parsedRequest.data),
      });

      const payload: unknown = await response.json();

      if (!response.ok) {
        const errorBody = payload as ApiErrorPayload;
        setApiError(
          errorBody.error || `Audit request failed (HTTP ${response.status}).`
        );
        setResult(null);
        return;
      }

      const validatedResponse = AuditResponseSchema.safeParse(payload);
      if (!validatedResponse.success) {
        setApiError("Received an unexpected audit response format.");
        setResult(null);
        return;
      }

      setResult(validatedResponse.data);
      scrollToResultsOnCompactScreens();
    } catch {
      setApiError("Network error while contacting the audit service.");
      setResult(null);
    } finally {
      setIsLoading(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void runAudit();
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
      <div className="min-w-0 lg:col-span-5">
        <AuditForm
          inputMode={inputMode}
          code={code}
          githubUrl={githubUrl}
          repoContext={repoContext}
          selectedFile={selectedFile}
          isFetchingFiles={isFetchingFiles}
          language={language}
          testFramework={testFramework}
          isLoading={isLoading}
          validationError={validationError}
          submitButtonRef={submitButtonRef}
          onInputModeChange={handleInputModeChange}
          onCodeChange={(value) => {
            setCode(value);
            if (validationError) setValidationError(null);
          }}
          onDropCodeFile={handleDropCodeFile}
          onDropError={(message) => setValidationError(message)}
          onGithubUrlChange={handleGithubUrlChange}
          onFetchRepoFiles={handleFetchRepoFiles}
          onSelectRepoFile={handleSelectRepoFile}
          onLanguageChange={setLanguage}
          onTestFrameworkChange={setTestFramework}
          onLoadSample={handleLoadSample}
          onClear={handleClear}
          onClearError={() => setValidationError(null)}
          onSubmit={handleSubmit}
        />
      </div>

      <div ref={resultsContainerRef} className="min-w-0 lg:col-span-7">
        <AuditResults
          result={result}
          submittedCode={submittedCode}
          isLoading={isLoading}
          error={apiError}
          onTrySample={handleTrySampleFromEmptyState}
          onRetry={() => void runAudit()}
        />
      </div>
    </div>
  );
}
