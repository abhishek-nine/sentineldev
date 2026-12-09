"use client";

import { Check, Copy, FileCode2, Wrench } from "lucide-react";
import type { ReactElement } from "react";
import type { CodeDiffView, UnitTestSuite } from "@/types/audit";

export interface PatchedCodePanelProps {
  patchedCode: string;
  submittedCode: string;
  codeDiffView: CodeDiffView;
  copiedTarget: string | null;
  onChangeDiffView: (view: CodeDiffView) => void;
  onCopyCode: (text: string, targetId: string) => void;
}

/**
 * Renders the Fixed / Patched Code tabpanel with optional Before/After comparison
 * toggle and one-click clipboard copy.
 */
export function PatchedCodePanel({
  patchedCode,
  submittedCode,
  codeDiffView,
  copiedTarget,
  onChangeDiffView,
  onCopyCode,
}: PatchedCodePanelProps): ReactElement {
  const activeCode =
    codeDiffView === "before" && submittedCode ? submittedCode : patchedCode;

  return (
    <div id="panel-patched" role="tabpanel" aria-labelledby="tab-patched">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-100">
          <Wrench className="h-4 w-4 text-emerald-300" aria-hidden="true" />
          Fixed / Patched Code
        </h3>

        <div className="flex flex-wrap items-center gap-2">
          {submittedCode.trim().length > 0 ? (
            <div
              role="group"
              aria-label="Code comparison view"
              className="inline-flex rounded-lg border border-slate-800 bg-slate-950 p-1"
            >
              <button
                type="button"
                aria-pressed={codeDiffView === "after"}
                onClick={() => onChangeDiffView("after")}
                className={`min-h-11 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400 ${
                  codeDiffView === "after"
                    ? "bg-blue-600 text-white"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                After (Patched)
              </button>
              <button
                type="button"
                aria-pressed={codeDiffView === "before"}
                onClick={() => onChangeDiffView("before")}
                className={`min-h-11 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400 ${
                  codeDiffView === "before"
                    ? "bg-blue-600 text-white"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                Before (Original)
              </button>
            </div>
          ) : null}

          <button
            type="button"
            onClick={() => onCopyCode(activeCode, "patched")}
            aria-label="Copy patched code"
            className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-100 transition-colors duration-150 hover:bg-slate-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
          >
            {copiedTarget === "patched" ? (
              <>
                <Check
                  className="h-4 w-4 text-emerald-300"
                  aria-hidden="true"
                />
                Copied!
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" aria-hidden="true" />
                Copy
              </>
            )}
          </button>
        </div>
      </div>
      <pre className="max-h-[420px] overflow-auto rounded-lg border border-slate-800 bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-100">
        <code>{activeCode}</code>
      </pre>
    </div>
  );
}

export interface UnitTestsPanelProps {
  unitTests: UnitTestSuite;
  copiedTarget: string | null;
  onCopyCode: (text: string, targetId: string) => void;
}

/**
 * Renders the Generated Unit Tests tabpanel with framework/filename metadata
 * and one-click clipboard copy.
 */
export function UnitTestsPanel({
  unitTests,
  copiedTarget,
  onCopyCode,
}: UnitTestsPanelProps): ReactElement {
  return (
    <div id="panel-tests" role="tabpanel" aria-labelledby="tab-tests">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-100">
          <FileCode2 className="h-4 w-4 text-blue-300" aria-hidden="true" />
          Generated Unit Tests
        </h3>
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-200">
            {unitTests.framework} • {unitTests.filename}
          </span>
          <button
            type="button"
            onClick={() => onCopyCode(unitTests.code, "tests")}
            aria-label="Copy generated unit tests"
            className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-100 transition-colors duration-150 hover:bg-slate-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
          >
            {copiedTarget === "tests" ? (
              <>
                <Check
                  className="h-4 w-4 text-emerald-300"
                  aria-hidden="true"
                />
                Copied!
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" aria-hidden="true" />
                Copy
              </>
            )}
          </button>
        </div>
      </div>
      <pre className="max-h-[420px] overflow-auto rounded-lg border border-slate-800 bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-100">
        <code>{unitTests.code}</code>
      </pre>
    </div>
  );
}
