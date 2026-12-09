"use client";

import type { FormEvent, KeyboardEvent } from "react";
import { Loader2, Play, Sparkles } from "lucide-react";
import {
  MAX_CODE_LENGTH,
  SUPPORTED_LANGUAGES,
  SUPPORTED_TEST_FRAMEWORKS,
  type SupportedLanguage,
  type SupportedTestFramework,
} from "@/lib/schemas";

export interface AuditFormProps {
  code: string;
  githubUrl: string;
  language: SupportedLanguage;
  testFramework: SupportedTestFramework;
  isLoading: boolean;
  validationError: string | null;
  onCodeChange: (value: string) => void;
  onGithubUrlChange: (value: string) => void;
  onLanguageChange: (value: SupportedLanguage) => void;
  onTestFrameworkChange: (value: SupportedTestFramework) => void;
  onLoadSample: () => void;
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
 * Accessible code input panel supporting pasted snippets, raw GitHub URLs,
 * language/test framework selection, and one-click sample loading.
 */
export function AuditForm({
  code,
  githubUrl,
  language,
  testFramework,
  isLoading,
  validationError,
  onCodeChange,
  onGithubUrlChange,
  onLanguageChange,
  onTestFrameworkChange,
  onLoadSample,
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
      className="rounded-xl border border-slate-700 bg-slate-900 p-6 shadow-lg"
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2
            id="audit-input-heading"
            className="text-lg font-semibold text-slate-100"
          >
            Source Code Input
          </h2>
          <p className="mt-1 text-sm text-slate-300">
            Paste code or provide a raw GitHub file URL to scan.
          </p>
        </div>
        <button
          type="button"
          onClick={onLoadSample}
          disabled={isLoading}
          className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-amber-400/60 bg-amber-500/15 px-3.5 py-2 text-sm font-medium text-amber-200 transition-colors hover:bg-amber-500/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <Sparkles className="h-4 w-4" aria-hidden="true" />
          Load Vulnerable Sample
        </button>
      </div>

      <form
        onSubmit={onSubmit}
        onKeyDown={handleKeyDown}
        noValidate
        className="space-y-5"
      >
        <div>
          <div className="mb-1.5 flex items-baseline justify-between gap-2">
            <label
              htmlFor="audit-code"
              className="block text-sm font-medium text-slate-100"
            >
              Code Snippet
            </label>
            <span
              id="code-char-count"
              aria-live="off"
              className="text-xs text-slate-300"
            >
              {code.length.toLocaleString()} / {MAX_CODE_LENGTH.toLocaleString()}{" "}
              chars
            </span>
          </div>
          <p id="code-help" className="mb-2 text-xs text-slate-300">
            Enter 10 to {MAX_CODE_LENGTH.toLocaleString()} characters, or leave
            blank when importing from a raw GitHub URL.
          </p>
          <textarea
            id="audit-code"
            name="code"
            rows={12}
            value={code}
            onChange={(event) => onCodeChange(event.target.value)}
            aria-describedby="code-help code-char-count"
            aria-invalid={Boolean(validationError) && !githubUrl.trim()}
            maxLength={MAX_CODE_LENGTH}
            placeholder="// Paste TypeScript, JavaScript, Python, or HTML here..."
            className="w-full rounded-lg border border-slate-600 bg-slate-950 px-3.5 py-3 font-mono text-sm leading-relaxed text-slate-100 placeholder:text-slate-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400"
          />
        </div>

        <div>
          <label
            htmlFor="github-url"
            className="mb-1.5 block text-sm font-medium text-slate-100"
          >
            Raw GitHub URL (optional)
          </label>
          <p id="github-url-help" className="mb-2 text-xs text-slate-300">
            Must start with{" "}
            <code className="rounded bg-slate-800 px-1 py-0.5 text-sky-300">
              https://raw.githubusercontent.com/
            </code>
          </p>
          <input
            id="github-url"
            name="githubUrl"
            type="url"
            value={githubUrl}
            onChange={(event) => onGithubUrlChange(event.target.value)}
            aria-describedby="github-url-help"
            placeholder="https://raw.githubusercontent.com/owner/repo/main/src/app.ts"
            className="min-h-11 w-full rounded-lg border border-slate-600 bg-slate-950 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="audit-language"
              className="mb-1.5 block text-sm font-medium text-slate-100"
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
              className="min-h-11 w-full rounded-lg border border-slate-600 bg-slate-950 px-3 py-2.5 text-sm text-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400"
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
              className="mb-1.5 block text-sm font-medium text-slate-100"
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
              className="min-h-11 w-full rounded-lg border border-slate-600 bg-slate-950 px-3 py-2.5 text-sm text-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400"
            >
              {SUPPORTED_TEST_FRAMEWORKS.map((framework) => (
                <option key={framework} value={framework}>
                  {FRAMEWORK_LABELS[framework]}
                </option>
              ))}
            </select>
          </div>
        </div>

        {validationError ? (
          <div
            role="alert"
            className="rounded-lg border border-rose-500/70 bg-rose-950/60 px-4 py-3 text-sm text-rose-100"
          >
            {validationError}
          </div>
        ) : null}

        <button
          type="submit"
          disabled={isLoading}
          className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-sky-600 px-5 py-3 text-base font-semibold text-white transition-colors hover:bg-sky-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300 disabled:cursor-not-allowed disabled:bg-sky-800 disabled:text-slate-200"
        >
          {isLoading ? (
            <>
              <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
              Auditing Code...
            </>
          ) : (
            <>
              <Play className="h-5 w-5" aria-hidden="true" />
              Audit Code
            </>
          )}
        </button>
      </form>
    </section>
  );
}
