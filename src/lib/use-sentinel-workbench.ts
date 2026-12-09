"use client";

import { useCallback, useRef, useState, type FormEvent } from "react";
import {
  requestCodeAudit,
  requestGithubRepoFiles,
  resolveAuditRequestPayload,
  scrollElementIntoViewOnMobile,
} from "@/lib/audit-client";
import {
  VULNERABLE_SAMPLE_CODE,
  VULNERABLE_SAMPLE_LANGUAGE,
} from "@/lib/sample-code";
import {
  GithubFilesRequestSchema,
  inferLanguageFromFilename,
  isSafeRawGithubUrl,
} from "@/lib/schemas";
import type {
  AuditInputMode,
  AuditResponse,
  GithubFilesResponse,
  SupportedLanguage,
  SupportedTestFramework,
} from "@/types/audit";

/**
 * Custom React hook encapsulating SentinelDev workbench state, client-side
 * Zod validation, API calls, and responsive scroll handling.
 */
export function useSentinelWorkbench() {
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

  const handleInputModeChange = useCallback((mode: AuditInputMode): void => {
    setInputMode(mode);
    setValidationError(null);
  }, []);

  const handleCodeChange = useCallback((value: string): void => {
    setCode(value);
    setValidationError((prev) => (prev ? null : prev));
  }, []);

  const handleClearError = useCallback((): void => {
    setValidationError(null);
  }, []);

  const handleDropError = useCallback((message: string): void => {
    setValidationError(message);
  }, []);

  const handleGithubUrlChange = useCallback((value: string): void => {
    setGithubUrl(value);
    setRepoContext((prev) => (prev ? null : prev));
    setSelectedFile("");
    setValidationError((prev) => (prev ? null : prev));
  }, []);

  const handleSelectRepoFile = useCallback((filePath: string): void => {
    setSelectedFile(filePath);
    setLanguage(inferLanguageFromFilename(filePath));
    setValidationError((prev) => (prev ? null : prev));
  }, []);

  const handleDropCodeFile = useCallback(
    (content: string, filename: string): void => {
      setInputMode("code");
      setCode(content);
      setLanguage(inferLanguageFromFilename(filename));
      setValidationError(null);
      setApiError(null);
    },
    []
  );

  const handleFetchRepoFiles = useCallback(async (): Promise<void> => {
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
      setValidationError(
        parsedRepoReq.error.issues[0]?.message ??
          "Please enter a valid GitHub repository URL."
      );
      return;
    }

    setIsFetchingFiles(true);
    try {
      const treeResult = await requestGithubRepoFiles(parsedRepoReq.data);
      if (!treeResult.ok) {
        setValidationError(treeResult.error);
        setRepoContext(null);
        setSelectedFile("");
        return;
      }

      setRepoContext(treeResult.data);
      const firstFile = treeResult.data.files[0] ?? "";
      setSelectedFile(firstFile);
      if (firstFile) setLanguage(inferLanguageFromFilename(firstFile));
    } finally {
      setIsFetchingFiles(false);
    }
  }, [githubUrl]);

  const handleLoadSample = useCallback((): void => {
    setInputMode("code");
    setCode(VULNERABLE_SAMPLE_CODE);
    setLanguage(VULNERABLE_SAMPLE_LANGUAGE);
    setValidationError(null);
    setApiError(null);
  }, []);

  const handleTrySampleFromEmptyState = useCallback((): void => {
    handleLoadSample();
    submitButtonRef.current?.focus();
  }, [handleLoadSample]);

  const handleClear = useCallback((): void => {
    if (inputMode === "code") {
      setCode("");
    } else {
      setGithubUrl("");
      setRepoContext(null);
      setSelectedFile("");
    }
    setValidationError(null);
    setApiError(null);
  }, [inputMode]);

  const runAudit = useCallback(async (): Promise<void> => {
    setValidationError(null);
    setApiError(null);

    const resolved = resolveAuditRequestPayload({
      inputMode,
      code,
      githubUrl,
      repoContext,
      selectedFile,
      language,
      testFramework,
    });
    if (!resolved.ok) {
      setValidationError(resolved.error);
      return;
    }

    setSubmittedCode(inputMode === "code" ? code : "");
    setIsLoading(true);
    try {
      const auditResult = await requestCodeAudit(resolved.data);
      if (!auditResult.ok) {
        setApiError(auditResult.error);
        setResult(null);
        return;
      }

      setResult(auditResult.data);
      scrollElementIntoViewOnMobile(resultsContainerRef.current);
    } finally {
      setIsLoading(false);
    }
  }, [
    code,
    githubUrl,
    inputMode,
    language,
    repoContext,
    selectedFile,
    testFramework,
  ]);

  const handleSubmit = useCallback(
    (event: FormEvent<HTMLFormElement>): void => {
      event.preventDefault();
      void runAudit();
    },
    [runAudit]
  );

  const handleRetry = useCallback((): void => {
    void runAudit();
  }, [runAudit]);

  return {
    inputMode,
    code,
    submittedCode,
    githubUrl,
    repoContext,
    selectedFile,
    isFetchingFiles,
    language,
    testFramework,
    isLoading,
    validationError,
    apiError,
    result,
    submitButtonRef,
    resultsContainerRef,
    setLanguage,
    setTestFramework,
    handleInputModeChange,
    handleCodeChange,
    handleClearError,
    handleDropError,
    handleGithubUrlChange,
    handleSelectRepoFile,
    handleDropCodeFile,
    handleFetchRepoFiles,
    handleLoadSample,
    handleTrySampleFromEmptyState,
    handleClear,
    handleSubmit,
    handleRetry,
  };
}
