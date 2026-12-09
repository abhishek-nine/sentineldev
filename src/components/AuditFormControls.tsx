"use client";

import { Loader2, Play } from "lucide-react";
import type { ReactElement, RefObject } from "react";
import {
  FRAMEWORK_LABELS,
  LANGUAGE_LABELS,
  SUPPORTED_LANGUAGES,
  SUPPORTED_TEST_FRAMEWORKS,
} from "@/lib/constants";
import type { SupportedLanguage, SupportedTestFramework } from "@/types/audit";

export interface AuditFormControlsProps {
  language: SupportedLanguage;
  testFramework: SupportedTestFramework;
  isLoading: boolean;
  isFetchingFiles: boolean;
  submitButtonRef?: RefObject<HTMLButtonElement | null>;
  onLanguageChange: (value: SupportedLanguage) => void;
  onTestFrameworkChange: (value: SupportedTestFramework) => void;
}

/**
 * Bottom action bar rendering Language/Test Framework selectors and the primary
 * full-width Audit Code submit button with keyboard shortcut hint.
 */
export function AuditFormControls({
  language,
  testFramework,
  isLoading,
  isFetchingFiles,
  submitButtonRef,
  onLanguageChange,
  onTestFrameworkChange,
}: AuditFormControlsProps): ReactElement {
  return (
    <>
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
          Shortcut:{" "}
          <kbd className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[11px] text-slate-200">
            Ctrl/Cmd + Enter
          </kbd>{" "}
          to audit
        </p>
      </div>
    </>
  );
}
