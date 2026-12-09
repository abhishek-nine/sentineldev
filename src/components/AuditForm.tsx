"use client";

import type { FormEvent, KeyboardEvent } from "react";
import {
  Code2,
  FolderSearch,
  Globe,
  Loader2,
  Play,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import {
  MAX_CODE_LENGTH,
  SUPPORTED_LANGUAGES,
  SUPPORTED_TEST_FRAMEWORKS,
  type GithubFilesResponse,
  type SupportedLanguage,
  type SupportedTestFramework,
} from "@/lib/schemas";

export type AuditInputMode = "code" | "url";

export interface AuditFormProps {
  inputMode: AuditInputMode;
  code: string;
  githubUrl: string;
  repoContext: GithubFilesResponse | null;
  selectedFile: string;
  isFetchingFiles: boolean;
  language: SupportedLanguage;
  testFramework: SupportedTestFramework;
  isLoading: boolean;
  validationError: string | null;
  onInputModeChange: (mode: AuditInputMode) => void;
  onCodeChange: (value: string) => void;
  onGithubUrlChange: (value: string) => void;
  onFetchRepoFiles: () => void;
  onSelectRepoFile: (filePath: string) => void;
  onLanguageChange: (value: SupportedLanguage) => void;
  onTestFrameworkChange: (value: SupportedTestFramework) => void;
  onLoadSample: () => void;
  onClear: () => void;
  onClearError: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}

const LANGUAGE_LABELS: Record<SupportedLanguage, string> = {
  auto: "Auto-detect",
  typescript: "TypeScript",
  javascript: "JavaScript",
  python: "Python",
  html: "HTML",
};

const FRAMEWORK_LABELS: Record<SupportedTestFramework, string> = {
  vitest: "Vitest",
  jest: "Jest",
  pytest: "Pytest",
};

/**
 * Modern, focused code input panel with a segmented Paste Code / GitHub Repo
 * toggle, repository file picker, monospace editor toolbar, and bottom action bar.
 */
export function AuditForm({
  inputMode,
  code,
  githubUrl,
  repoContext,
  selectedFile,
  isFetchingFiles,
  language,
  testFramework,
  isLoading,
  validationError,
  onInputModeChange,
  onCodeChange,
  onGithubUrlChange,
  onFetchRepoFiles,
  onSelectRepoFile,
  onLanguageChange,
  onTestFrameworkChange,
  onLoadSample,
  onClear,
  onClearError,
  onSubmit,
}: AuditFormProps) {
  function handleKeyDown(event: KeyboardEvent<HTMLFormElement>) {
    if (event.key === "Escape" && validationError) {
      onClearError();
    }
  }

  return (
    <section
      aria-labelledby="audit-input-heading"
      className="rounded-xl border border-slate-800 bg-slate-900/70 p-5 shadow-xl backdrop-blur"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2
          id="audit-input-heading"
          className="text-sm font-semibold uppercase tracking-wider text-slate-200"
        >
          Source Input
        </h2>

        <div
          role="group"
          aria-label="Source input mode"
          className="inline-flex rounded-lg border border-slate-800 bg-slate-950 p-1"
        >
          <button
            type="button"
            aria-pressed={inputMode === "code"}
            onClick={() => onInputModeChange("code")}
            className={`inline-flex min-h-9 items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 ${
              inputMode === "code"
                ? "bg-slate-800 text-slate-100 shadow-sm"
                : "text-slate-300 hover:text-slate-100"
            }`}
          >
            <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
            Paste Code
          </button>
          <button
            type="button"
            aria-pressed={inputMode === "url"}
            onClick={() => onInputModeChange("url")}
            className={`inline-flex min-h-9 items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 ${
              inputMode === "url"
                ? "bg-slate-800 text-slate-100 shadow-sm"
                : "text-slate-300 hover:text-slate-100"
            }`}
          >
            <Globe className="h-3.5 w-3.5" aria-hidden="true" />
            GitHub Repo
          </button>
        </div>
      </div>

      <form
        onSubmit={onSubmit}
        onKeyDown={handleKeyDown}
        noValidate
        className="space-y-4"
      >
        <div className="overflow-hidden rounded-lg border border-slate-800 bg-slate-950/90">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-900/60 px-3.5 py-2">
            {inputMode === "code" ? (
              <label
                htmlFor="audit-code"
                className="text-xs font-medium text-slate-200"
              >
                Code Snippet
              </label>
            ) : (
              <label
                htmlFor="github-url"
                className="text-xs font-medium text-slate-200"
              >
                GitHub Repo or Raw URL
              </label>
            )}

            <div className="flex flex-wrap items-center gap-2">
              {inputMode === "code" ? (
                <span
                  id="code-char-count"
                  aria-live="off"
                  className="text-xs tabular-nums text-slate-300"
                >
                  {code.length.toLocaleString()} /{" "}
                  {MAX_CODE_LENGTH.toLocaleString()}
                </span>
              ) : null}

              <button
                type="button"
                onClick={onLoadSample}
                disabled={isLoading || isFetchingFiles}
                className="inline-flex min-h-8 items-center gap-1.5 rounded-md border border-amber-400/50 bg-amber-500/15 px-2.5 py-1 text-xs font-medium text-amber-200 transition-colors hover:bg-amber-500/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Load Vulnerable Sample
              </button>

              <button
                type="button"
                onClick={onClear}
                disabled={isLoading || isFetchingFiles}
                className="inline-flex min-h-8 items-center gap-1 rounded-md border border-slate-700 bg-slate-800/80 px-2.5 py-1 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Clear
              </button>
            </div>
          </div>

          {inputMode === "code" ? (
            <div className="p-3">
              <textarea
                id="audit-code"
                name="code"
                rows={13}
                value={code}
                onChange={(event) => onCodeChange(event.target.value)}
                aria-describedby={
                  validationError
                    ? "code-help code-char-count audit-validation-error"
                    : "code-help code-char-count"
                }
                aria-invalid={Boolean(validationError)}
                maxLength={MAX_CODE_LENGTH}
                placeholder="// Paste TypeScript, JavaScript, Python, or HTML (10–15,000 chars)..."
                className="w-full resize-y bg-transparent font-mono text-sm leading-relaxed text-slate-100 placeholder:text-slate-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400"
              />
              <p id="code-help" className="mt-1.5 text-xs text-slate-300">
                Code is wrapped as untrusted data and never stored.
              </p>
            </div>
          ) : (
            <div className="space-y-3 p-3.5">
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  id="github-url"
                  name="githubUrl"
                  type="url"
                  value={githubUrl}
                  onChange={(event) => onGithubUrlChange(event.target.value)}
                  aria-describedby={
                    validationError
                      ? "github-url-help audit-validation-error"
                      : "github-url-help"
                  }
                  aria-invalid={Boolean(validationError)}
                  placeholder="https://github.com/owner/repo"
                  className="min-h-11 flex-1 rounded-md border border-slate-700 bg-slate-900 px-3 py-2 font-mono text-sm text-slate-100 placeholder:text-slate-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400"
                />
                <button
                  type="button"
                  onClick={onFetchRepoFiles}
                  disabled={isFetchingFiles || isLoading}
                  className="inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-md border border-slate-600 bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-100 transition-colors hover:bg-slate-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isFetchingFiles ? (
                    <>
                      <Loader2
                        className="h-4 w-4 animate-spin"
                        aria-hidden="true"
                      />
                      Fetching...
                    </>
                  ) : (
                    <>
                      <FolderSearch className="h-4 w-4" aria-hidden="true" />
                      Fetch Files
                    </>
                  )}
                </button>
              </div>

              <p id="github-url-help" className="text-xs text-slate-300">
                Paste a public{" "}
                <code className="rounded bg-slate-800 px-1 py-0.5 text-sky-300">
                  https://github.com/owner/repo
                </code>{" "}
                URL and click Fetch Files, or paste a direct{" "}
                <code className="rounded bg-slate-800 px-1 py-0.5 text-sky-300">
                  raw.githubusercontent.com
                </code>{" "}
                URL.
              </p>

              {repoContext ? (
                <div className="rounded-md border border-slate-800 bg-slate-900/70 p-3">
                  {repoContext.files.length === 0 ? (
                    <p className="text-xs text-amber-200">
                      No auditable source files found in{" "}
                      {repoContext.owner}/{repoContext.repo} (
                      {repoContext.branch}).
                    </p>
                  ) : (
                    <div>
                      <label
                        htmlFor="github-file-select"
                        className="mb-1.5 block text-xs font-medium text-slate-200"
                      >
                        Select File to Audit ({repoContext.files.length} files
                        in {repoContext.owner}/{repoContext.repo}@
                        {repoContext.branch})
                      </label>
                      <select
                        id="github-file-select"
                        name="githubFile"
                        value={selectedFile}
                        onChange={(event) =>
                          onSelectRepoFile(event.target.value)
                        }
                        className="min-h-11 w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-xs text-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400"
                      >
                        {repoContext.files.map((filePath) => (
                          <option key={filePath} value={filePath}>
                            {filePath}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>
              ) : null}
            </div>
          )}
        </div>

        {validationError ? (
          <div
            id="audit-validation-error"
            role="alert"
            className="rounded-lg border border-rose-500/70 bg-rose-950/60 px-3.5 py-2.5 text-sm text-rose-100"
          >
            {validationError}
          </div>
        ) : null}

        <div className="flex flex-col gap-3 border-t border-slate-800 pt-4 sm:flex-row sm:items-end">
          <div className="grid flex-1 grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="audit-language"
                className="mb-1 block text-xs font-medium text-slate-200"
              >
                Language
              </label>
              <select
                id="audit-language"
                name="language"
                value={language}
                onChange={(event) =>
                  onLanguageChange(event.target.value as SupportedLanguage)
                }
                className="min-h-11 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400"
              >
                {SUPPORTED_LANGUAGES.map((lang) => (
                  <option key={lang} value={lang}>
                    {LANGUAGE_LABELS[lang]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="test-framework"
                className="mb-1 block text-xs font-medium text-slate-200"
              >
                Test Framework
              </label>
              <select
                id="test-framework"
                name="testFramework"
                value={testFramework}
                onChange={(event) =>
                  onTestFrameworkChange(
                    event.target.value as SupportedTestFramework
                  )
                }
                className="min-h-11 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400"
              >
                {SUPPORTED_TEST_FRAMEWORKS.map((framework) => (
                  <option key={framework} value={framework}>
                    {FRAMEWORK_LABELS[framework]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading || isFetchingFiles}
            className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-lg bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-sky-500/20 transition-colors hover:bg-sky-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300 disabled:cursor-not-allowed disabled:bg-sky-800 disabled:text-slate-200"
          >
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Auditing...
              </>
            ) : (
              <>
                <Play className="h-4 w-4" aria-hidden="true" />
                Audit Code
              </>
            )}
          </button>
        </div>
      </form>
    </section>
  );
}
