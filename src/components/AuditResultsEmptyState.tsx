"use client";

import { ShieldCheck, Sparkles } from "lucide-react";
import type { ReactElement } from "react";

export interface AuditResultsEmptyStateProps {
  onTrySample: () => void;
}

const ONBOARDING_STEPS = [
  {
    step: "1",
    title: "Paste code or import a GitHub repo",
    subtitle: "Supports TypeScript, JavaScript, Python, and HTML.",
  },
  {
    step: "2",
    title: "Run the AI audit",
    subtitle: "Inspect CWE findings, WCAG rules, and severity filters.",
  },
  {
    step: "3",
    title: "Copy patched code & unit tests",
    subtitle: "Compare before/after fixes and export a Markdown report.",
  },
] as const;

/**
 * Onboarding empty state rendered in the results panel before the first audit.
 */
export function AuditResultsEmptyState({
  onTrySample,
}: AuditResultsEmptyStateProps): ReactElement {
  return (
    <div className="flex flex-col items-center rounded-xl border border-dashed border-slate-800 bg-slate-950/60 px-6 py-8 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-blue-500/30 bg-blue-500/10 text-blue-300">
        <ShieldCheck className="h-7 w-7" aria-hidden="true" />
      </div>
      <h3 className="mt-4 text-base font-semibold text-slate-100">
        Audit your code in seconds
      </h3>
      <p className="mt-1 max-w-md text-sm text-slate-300">
        Catch vulnerabilities, verify WCAG 2.1 AA accessibility, and generate
        ready-to-run unit tests.
      </p>

      <ol className="mt-6 w-full max-w-md space-y-2.5 text-left">
        {ONBOARDING_STEPS.map(({ step, title, subtitle }) => (
          <li
            key={step}
            className="flex items-start gap-3 rounded-lg border border-slate-800 bg-slate-900/70 p-3"
          >
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-600/20 text-xs font-semibold text-blue-300">
              {step}
            </span>
            <div>
              <p className="text-sm font-medium text-slate-100">{title}</p>
              <p className="text-xs text-slate-300">{subtitle}</p>
            </div>
          </li>
        ))}
      </ol>

      <button
        type="button"
        onClick={onTrySample}
        className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-blue-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-300"
      >
        <Sparkles className="h-4 w-4" aria-hidden="true" />
        Try the sample
      </button>
    </div>
  );
}
