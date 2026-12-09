"use client";

import { useState, type FormEvent } from "react";
import { AuditForm, type AuditInputMode } from "@/components/AuditForm";
import { AuditResults } from "@/components/AuditResults";
import {
  VULNERABLE_SAMPLE_CODE,
  VULNERABLE_SAMPLE_LANGUAGE,
} from "@/lib/sample-code";
import {
  AuditRequestSchema,
  AuditResponseSchema,
  type AuditResponse,
  type SupportedLanguage,
  type SupportedTestFramework,
} from "@/lib/schemas";

interface ApiErrorPayload {
  error?: string;
}

/**
 * Interactive SentinelDev workbench coordinating the segmented input panel,
 * client-side Zod preflight checks, `/api/audit` calls, and tabbed results.
 */
export function SentinelWorkbench() {
  const [inputMode, setInputMode] = useState<AuditInputMode>("code");
  const [code, setCode] = useState("");
  const [githubUrl, setGithubUrl] = useState("");
  const [language, setLanguage] = useState<SupportedLanguage>("auto");
  const [testFramework, setTestFramework] =
    useState<SupportedTestFramework>("vitest");
  const [isLoading, setIsLoading] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);
  const [result, setResult] = useState<AuditResponse | null>(null);

  function handleInputModeChange(mode: AuditInputMode) {
    setInputMode(mode);
    setValidationError(null);
  }

  function handleLoadSample() {
    setInputMode("code");
    setCode(VULNERABLE_SAMPLE_CODE);
    setLanguage(VULNERABLE_SAMPLE_LANGUAGE);
    setValidationError(null);
    setApiError(null);
  }

  function handleClear() {
    if (inputMode === "code") {
      setCode("");
    } else {
      setGithubUrl("");
    }
    setValidationError(null);
    setApiError(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setValidationError(null);
    setApiError(null);

    const requestCandidate =
      inputMode === "code"
        ? { code, language, testFramework }
        : { githubUrl, language, testFramework };

    const parsedRequest = AuditRequestSchema.safeParse(requestCandidate);

    if (!parsedRequest.success) {
      const firstIssue = parsedRequest.error.issues[0];
      setValidationError(
        firstIssue?.message ?? "Please check your audit input fields."
      );
      return;
    }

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
    } catch {
      setApiError("Network error while contacting the audit service.");
      setResult(null);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
      <div className="lg:col-span-5">
        <AuditForm
          inputMode={inputMode}
          code={code}
          githubUrl={githubUrl}
          language={language}
          testFramework={testFramework}
          isLoading={isLoading}
          validationError={validationError}
          onInputModeChange={handleInputModeChange}
          onCodeChange={(value) => {
            setCode(value);
            if (validationError) setValidationError(null);
          }}
          onGithubUrlChange={(value) => {
            setGithubUrl(value);
            if (validationError) setValidationError(null);
          }}
          onLanguageChange={setLanguage}
          onTestFrameworkChange={setTestFramework}
          onLoadSample={handleLoadSample}
          onClear={handleClear}
          onClearError={() => setValidationError(null)}
          onSubmit={handleSubmit}
        />
      </div>

      <div className="lg:col-span-7">
        <AuditResults result={result} isLoading={isLoading} error={apiError} />
      </div>
    </div>
  );
}
