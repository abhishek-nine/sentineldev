"use client";

import {
  memo,
  useCallback,
  useMemo,
  useState,
  type DragEvent,
  type FormEvent,
  type KeyboardEvent,
  type RefObject,
} from "react";
import {
  Code2,
  FolderSearch,
  Globe,
  Loader2,
  Play,
  Sparkles,
  Upload,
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

const NEAR_LIMIT_CHARS = 13_000;
const MAX_VISIBLE_GUTTER_LINES = 14;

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
  submitButtonRef?: RefObject<HTMLButtonElement | null>;
  onInputModeChange: (mode: AuditInputMode) => void;
  onCodeChange: (value: string) => void;
  onDropCodeFile: (content: string, filename: string) => void;
  onDropError: (message: string) => void;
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

function getCharCounterClass(length: number): string {
  if (length > MAX_CODE_LENGTH) {
    return "text-rose-300 font-semibold";
  }
  if (length >= NEAR_LIMIT_CHARS) {
    return "text-amber-300 font-medium";
  }
  return "text-slate-300";
}

/**
 * Calm, intuitive code input panel with segmented Paste Code / GitHub Repo toggle,
 * line-numbered monospace editor with drag-and-drop, inline field validation,
 * and a clear full-width Audit Code primary action.
 */
export const AuditForm = memo(function AuditForm({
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
  submitButtonRef,
  onInputModeChange,
  onCodeChange,
  onDropCodeFile,
  onDropError,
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
  const [isDragging, setIsDragging] = useState(false);

  const { lineNumbers, hasOverflowLines } = useMemo(() => {
    const count = Math.max(1, code.split("\n").length);
    const visibleCount = Math.min(count, MAX_VISIBLE_GUTTER_LINES);
    return {
      lineNumbers: Array.from({ length: visibleCount }, (_, idx) => idx + 1),
      hasOverflowLines: count > MAX_VISIBLE_GUTTER_LINES,
    };
  }, [code]);

  const handleFormKeyDown = useCallback(
    (event: KeyboardEvent<HTMLFormElement>) => {
      if (event.key === "Escape" && validationError) {
        onClearError();
        return;
      }

      if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
        event.preventDefault();
        if (!isLoading && !isFetchingFiles) {
          event.currentTarget.requestSubmit();
        }
      }
    },
    [validationError, onClearError, isLoading, isFetchingFiles]
  );

  const handleDragOver = useCallback(
    (event: DragEvent<HTMLDivElement>) => {
      event.preventDefault();
      if (!isDragging) {
        setIsDragging(true);
      }
    },
    [isDragging]
  );

  const handleDragLeave = useCallback((event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback(
    async (event: DragEvent<HTMLDivElement>) => {
      event.preventDefault();
      setIsDragging(false);

      const file = event.dataTransfer.files?.[0];
      if (!file) {
        return;
      }

      try {
        const content = await file.text();
        if (content.length > MAX_CODE_LENGTH) {
          onDropError(
            `Dropped file exceeds the ${MAX_CODE_LENGTH.toLocaleString()} character limit.`
          );
          return;
        }
        onDropCodeFile(content, file.name);
      } catch {
        onDropError("Could not read the dropped file.");
      }
    },
    [onDropCodeFile, onDropError]
  );

  return (
    <section
      aria-labelledby="audit-input-heading"
      className="rounded-xl border border-slate-800 bg-slate-900/80 p-4 shadow-lg sm:p-6"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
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
            className={`inline-flex min-h-11 items-center gap-1.5 rounded-md px-3 py-2 text-xs font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400 ${
              inputMode === "code"
                ? "bg-blue-600 text-white"
                : "text-slate-300 hover:text-white"
            }`}
          >
            <Code2 className="h-4 w-4" aria-hidden="true" />
            Paste Code
          </button>
          <button
            type="button"
            aria-pressed={inputMode === "url"}
            onClick={() => onInputModeChange("url")}
            className={`inline-flex min-h-11 items-center gap-1.5 rounded-md px-3 py-2 text-xs font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400 ${
              inputMode === "url"
                ? "bg-blue-600 text-white"
                : "text-slate-300 hover:text-white"
            }`}
          >
            <Globe className="h-4 w-4" aria-hidden="true" />
            GitHub Repo
          </button>
        </div>
      </div>

      <form
        onSubmit={onSubmit}
        onKeyDown={handleFormKeyDown}
        noValidate
        className="space-y-4"
      >
        <div
          onDragOver={inputMode === "code" ? handleDragOver : undefined}
          onDragLeave={inputMode === "code" ? handleDragLeave : undefined}
          onDrop={inputMode === "code" ? handleDrop : undefined}
          className={`overflow-hidden rounded-xl border bg-slate-950 transition-colors duration-150 ${
            isDragging
              ? "border-blue-400 ring-2 ring-blue-500/30"
              : "border-slate-800"
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-900/70 px-4 py-2">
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
                  className={`text-xs tabular-nums ${getCharCounterClass(
                    code.length
                  )}`}
                >
                  {code.length.toLocaleString()} /{" "}
                  {MAX_CODE_LENGTH.toLocaleString()}
                </span>
              ) : null}

              <button
                type="button"
                onClick={onLoadSample}
                disabled={isLoading || isFetchingFiles}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-slate-700 bg-transparent px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors duration-150 hover:bg-slate-800 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Sparkles className="h-3.5 w-3.5 text-blue-300" aria-hidden="true" />
                Load Vulnerable Sample
              </button>

              <button
                type="button"
                onClick={onClear}
                disabled={isLoading || isFetchingFiles}
                className="inline-flex min-h-11 items-center rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-300 transition-colors duration-150 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400 disabled:cursor-not-allowed disabled:opacity-60"
              >
                Clear
              </button>
            </div>
          </div>

          {inputMode === "code" ? (
            <div className="p-2">
              <div className="flex">
                <div
                  aria-hidden="true"
                  className="hidden select-none border-r border-slate-800/80 py-2 pr-3 pl-2 text-right font-mono text-xs leading-relaxed text-slate-400 sm:block"
                >
                  {lineNumbers.map((num) => (
                    <div key={num}>{num}</div>
                  ))}
                  {hasOverflowLines ? <div>…</div> : null}
                </div>
                <textarea
                  id="audit-code"
                  name="code"
                  value={code}
                  onChange={(event) => onCodeChange(event.target.value)}
                  aria-describedby={
                    validationError
                      ? "code-help code-char-count audit-validation-error"
                      : "code-help code-char-count"
                  }
                  aria-invalid={Boolean(validationError)}
                  placeholder="// Paste code here or drag & drop a source file (10–15,000 chars)..."
                  className="h-72 min-h-[280px] w-full resize-y bg-transparent px-3 py-2 font-mono text-sm leading-relaxed text-slate-100 placeholder:text-slate-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
                />
              </div>
              <p
                id="code-help"
                className="mt-1 flex items-center gap-1.5 px-2 pb-1 text-xs text-slate-300"
              >
                <Upload className="h-3.5 w-3.5 text-slate-300" aria-hidden="true" />
                Drag &amp; drop a file or paste 10–15,000 characters. Wrapped as
                untrusted data.
              </p>
              {validationError ? (
                <p
                  id="audit-validation-error"
                  role="alert"
                  className="mt-1 px-2 pb-1 text-xs font-medium text-rose-300"
                >
                  {validationError}
                </p>
              ) : null}
            </div>
          ) : (
            <div className="space-y-3 p-4">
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
                  placeholder="https://github.com/vercel/next.js"
                  className="min-h-11 flex-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 font-mono text-sm text-slate-100 placeholder:text-slate-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
                />
                <button
                  type="button"
                  onClick={onFetchRepoFiles}
                  disabled={isFetchingFiles || isLoading}
                  className="inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-100 transition-colors duration-150 hover:bg-slate-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400 disabled:cursor-not-allowed disabled:opacity-60"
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

              <div id="github-url-help" className="space-y-1 text-xs text-slate-300">
                <p>
                  Example:{" "}
                  <code className="rounded bg-slate-800 px-1.5 py-0.5 text-blue-300">
                    https://github.com/vercel/next.js
                  </code>
                </p>
                <p>
                  Or paste a{" "}
                  <code className="rounded bg-slate-800 px-1.5 py-0.5 text-blue-300">
                    raw.githubusercontent.com
                  </code>{" "}
                  link directly.
                </p>
              </div>

              {validationError ? (
                <p
                  id="audit-validation-error"
                  role="alert"
                  className="text-xs font-medium text-rose-300"
                >
                  {validationError}
                </p>
              ) : null}

              {repoContext ? (
                <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-3">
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
                        className="min-h-11 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-xs text-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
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

        <div className="grid grid-cols-2 gap-3">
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
              className="min-h-11 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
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
              className="min-h-11 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
            >
              {SUPPORTED_TEST_FRAMEWORKS.map((framework) => (
                <option key={framework} value={framework}>
                  {FRAMEWORK_LABELS[framework]}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="sticky bottom-3 z-20 rounded-xl bg-slate-900/95 pt-1 backdrop-blur sm:static sm:bg-transparent sm:pt-0">
          <button
            ref={submitButtonRef}
            type="submit"
            disabled={isLoading || isFetchingFiles}
            className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-base font-semibold text-white shadow-sm transition-colors duration-150 hover:bg-blue-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-300 disabled:cursor-not-allowed disabled:bg-blue-800 disabled:text-slate-200"
          >
            {isLoading ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                Auditing...
              </>
            ) : (
              <>
                <Play className="h-5 w-5" aria-hidden="true" />
                Audit Code
              </>
            )}
          </button>
          <p className="mt-1.5 text-center text-xs text-slate-300">
            Shortcut: <kbd className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[11px] text-slate-200">Ctrl/Cmd + Enter</kbd> to audit
          </p>
        </div>
      </form>
    </section>
  );
});
