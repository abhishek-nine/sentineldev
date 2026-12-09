"use client";

import { Code2, Globe, Sparkles } from "lucide-react";
import type { ReactElement } from "react";
import { MAX_CODE_LENGTH, NEAR_LIMIT_CHARS } from "@/lib/constants";
import type { AuditInputMode } from "@/types/audit";

function getCharCounterClass(length: number): string {
  if (length > MAX_CODE_LENGTH) return "text-rose-300 font-semibold";
  if (length >= NEAR_LIMIT_CHARS) return "text-amber-300 font-medium";
  return "text-slate-300";
}

/**
 * Top section header for `AuditForm` with the Paste Code / GitHub Repo mode toggle.
 */
export function AuditFormModeHeader({
  inputMode,
  onInputModeChange,
}: {
  inputMode: AuditInputMode;
  onInputModeChange: (mode: AuditInputMode) => void;
}): ReactElement {
  return (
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
  );
}

/**
 * Editor toolbar containing the active input label, character counter,
 * Load Vulnerable Sample, and Clear controls.
 */
export function AuditEditorToolbar({
  inputMode,
  codeLength,
  disabled,
  onLoadSample,
  onClear,
}: {
  inputMode: AuditInputMode;
  codeLength: number;
  disabled: boolean;
  onLoadSample: () => void;
  onClear: () => void;
}): ReactElement {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-900/70 px-4 py-2">
      {inputMode === "code" ? (
        <label htmlFor="audit-code" className="text-xs font-medium text-slate-200">
          Code Snippet
        </label>
      ) : (
        <label htmlFor="github-url" className="text-xs font-medium text-slate-200">
          GitHub Repo or Raw URL
        </label>
      )}

      <div className="flex flex-wrap items-center gap-2">
        {inputMode === "code" ? (
          <span
            id="code-char-count"
            aria-live="off"
            className={`text-xs tabular-nums ${getCharCounterClass(codeLength)}`}
          >
            {codeLength.toLocaleString()} / {MAX_CODE_LENGTH.toLocaleString()}
          </span>
        ) : null}

        <button
          type="button"
          onClick={onLoadSample}
          disabled={disabled}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-slate-700 bg-transparent px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors duration-150 hover:bg-slate-800 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <Sparkles className="h-3.5 w-3.5 text-blue-300" aria-hidden="true" />
          Load Vulnerable Sample
        </button>

        <button
          type="button"
          onClick={onClear}
          disabled={disabled}
          className="inline-flex min-h-11 items-center rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-300 transition-colors duration-150 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400 disabled:cursor-not-allowed disabled:opacity-60"
        >
          Clear
        </button>
      </div>
    </div>
  );
}
