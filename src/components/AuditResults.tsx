"use client";

import { useState } from "react";
import {
  Accessibility,
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  FileCode2,
  ShieldAlert,
  ShieldCheck,
  Wrench,
} from "lucide-react";
import { formatAuditReportMarkdown } from "@/lib/report";
import type {
  AccessibilityIssue,
  AuditResponse,
  SecurityIssue,
} from "@/lib/schemas";

export interface AuditResultsProps {
  result: AuditResponse | null;
  isLoading: boolean;
  error: string | null;
}

const SECURITY_SEVERITY_STYLES: Record<SecurityIssue["severity"], string> = {
  critical: "border-rose-400/70 bg-rose-950/70 text-rose-100",
  high: "border-orange-400/70 bg-orange-950/70 text-orange-100",
  medium: "border-amber-400/70 bg-amber-950/70 text-amber-100",
  low: "border-sky-400/70 bg-sky-950/70 text-sky-100",
};

const A11Y_SEVERITY_STYLES: Record<AccessibilityIssue["severity"], string> = {
  high: "border-orange-400/70 bg-orange-950/70 text-orange-100",
  medium: "border-amber-400/70 bg-amber-950/70 text-amber-100",
  low: "border-sky-400/70 bg-sky-950/70 text-sky-100",
};

function getScoreBadgeClass(score: number): string {
  if (score >= 85) {
    return "border-emerald-400/70 bg-emerald-950/70 text-emerald-100";
  }
  if (score >= 60) {
    return "border-amber-400/70 bg-amber-950/70 text-amber-100";
  }
  return "border-rose-400/70 bg-rose-950/70 text-rose-100";
}

function getScoreLabel(score: number): string {
  if (score >= 85) {
    return "Strong";
  }
  if (score >= 60) {
    return "Needs Hardening";
  }
  return "Critical Risk";
}

/**
 * Accessible results panel rendering overall score, summary, security issues,
 * WCAG AA accessibility findings, and copyable generated unit tests.
 */
export function AuditResults({ result, isLoading, error }: AuditResultsProps) {
  const [copiedTarget, setCopiedTarget] = useState<"tests" | "patched" | null>(
    null
  );

  async function handleCopyText(text: string, target: "tests" | "patched") {
    if (!text) {
      return;
    }

    try {
      await navigator.clipboard.writeText(text);
      setCopiedTarget(target);
      setTimeout(() => {
        setCopiedTarget((current) => (current === target ? null : current));
      }, 2000);
    } catch {
      setCopiedTarget(null);
    }
  }

  function handleDownloadReport() {
    if (!result) {
      return;
    }

    const markdown = formatAuditReportMarkdown(result);
    const blob = new Blob([markdown], { type: "text/markdown;charset=utf-8" });
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = objectUrl;
    link.download = "sentineldev-audit-report.md";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(objectUrl);
  }

  return (
    <section
      aria-labelledby="audit-results-heading"
      aria-live="polite"
      aria-busy={isLoading}
      className="rounded-xl border border-slate-700 bg-slate-900 p-6 shadow-lg"
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h2
          id="audit-results-heading"
          className="text-lg font-semibold text-slate-100"
        >
          Audit Results
        </h2>
        {result ? (
          <div className="flex flex-wrap items-center gap-2.5">
            <div
              className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1 text-sm font-semibold ${getScoreBadgeClass(
                result.overallScore
              )}`}
            >
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              <span>
                Score: {result.overallScore} / 100 ({getScoreLabel(result.overallScore)})
              </span>
            </div>
            <button
              type="button"
              onClick={handleDownloadReport}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-slate-600 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-100 transition-colors hover:bg-slate-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Download Report (.md)
            </button>
          </div>
        ) : null}
      </div>

      {error ? (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-lg border border-rose-500/70 bg-rose-950/60 p-4 text-sm text-rose-100"
        >
          <AlertTriangle
            className="mt-0.5 h-5 w-5 shrink-0 text-rose-300"
            aria-hidden="true"
          />
          <div>
            <p className="font-semibold">Audit failed</p>
            <p className="mt-1 text-rose-200">{error}</p>
          </div>
        </div>
      ) : null}

      {isLoading ? (
        <div className="space-y-4 rounded-lg border border-slate-700 bg-slate-950/70 p-6">
          <p className="text-sm font-medium text-sky-200">
            Running security, WCAG AA accessibility, and unit test synthesis...
          </p>
          <div className="space-y-3" aria-hidden="true">
            <div className="h-4 w-3/4 animate-pulse rounded bg-slate-800" />
            <div className="h-20 w-full animate-pulse rounded bg-slate-800" />
            <div className="h-20 w-full animate-pulse rounded bg-slate-800" />
          </div>
        </div>
      ) : null}

      {!isLoading && !error && !result ? (
        <div className="rounded-lg border border-dashed border-slate-700 bg-slate-950/50 p-8 text-center">
          <ShieldCheck
            className="mx-auto h-10 w-10 text-slate-400"
            aria-hidden="true"
          />
          <p className="mt-3 text-base font-medium text-slate-200">
            Ready to audit your code
          </p>
          <p className="mt-1 text-sm text-slate-300">
            Submit a snippet or load the vulnerable sample to inspect security
            findings, WCAG 2.1 AA issues, and generated unit tests.
          </p>
        </div>
      ) : null}

      {!isLoading && result ? (
        <div className="space-y-6">
          <div className="rounded-lg border border-slate-700 bg-slate-950/70 p-4">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-300">
              Executive Summary
            </h3>
            <p className="mt-2 max-w-[80ch] text-sm leading-relaxed text-slate-100">
              {result.summary}
            </p>
          </div>

          <div>
            <h3 className="mb-3 flex items-center gap-2 text-base font-semibold text-slate-100">
              <ShieldAlert
                className="h-5 w-5 text-rose-300"
                aria-hidden="true"
              />
              Security Issues ({result.securityIssues.length})
            </h3>
            {result.securityIssues.length === 0 ? (
              <p className="flex items-center gap-2 rounded-lg border border-emerald-500/40 bg-emerald-950/40 px-4 py-3 text-sm text-emerald-100">
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                No security vulnerabilities detected.
              </p>
            ) : (
              <ul className="space-y-3">
                {result.securityIssues.map((issue, index) => (
                  <li
                    key={`${issue.title}-${index}`}
                    className="rounded-lg border border-slate-700 bg-slate-950/80 p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-slate-100">
                        {issue.title}
                      </span>
                      <div className="flex flex-wrap items-center gap-2">
                        {issue.cweId ? (
                          <span className="rounded border border-violet-400/60 bg-violet-950/70 px-2 py-0.5 text-xs font-semibold text-violet-100">
                            {issue.cweId}
                          </span>
                        ) : null}
                        <span className="rounded border border-slate-600 bg-slate-800 px-2 py-0.5 text-xs font-medium text-slate-200">
                          {issue.line !== null
                            ? `Line ${issue.line}`
                            : "General"}
                        </span>
                        <span
                          className={`rounded border px-2 py-0.5 text-xs font-semibold uppercase ${
                            SECURITY_SEVERITY_STYLES[issue.severity]
                          }`}
                        >
                          {issue.severity}
                        </span>
                      </div>
                    </div>
                    <p className="mt-2 text-sm text-slate-300">
                      {issue.description}
                    </p>
                    <p className="mt-2 text-sm text-emerald-200">
                      <span className="font-semibold">Fix:</span> {issue.fix}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div>
            <h3 className="mb-3 flex items-center gap-2 text-base font-semibold text-slate-100">
              <Accessibility
                className="h-5 w-5 text-sky-300"
                aria-hidden="true"
              />
              Accessibility Issues ({result.accessibilityIssues.length})
            </h3>
            {result.accessibilityIssues.length === 0 ? (
              <p className="flex items-center gap-2 rounded-lg border border-emerald-500/40 bg-emerald-950/40 px-4 py-3 text-sm text-emerald-100">
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                No WCAG AA accessibility issues detected.
              </p>
            ) : (
              <ul className="space-y-3">
                {result.accessibilityIssues.map((issue, index) => (
                  <li
                    key={`${issue.wcagRule}-${index}`}
                    className="rounded-lg border border-slate-700 bg-slate-950/80 p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-slate-100">
                        {issue.wcagRule}
                      </span>
                      <span
                        className={`rounded border px-2 py-0.5 text-xs font-semibold uppercase ${
                          A11Y_SEVERITY_STYLES[issue.severity]
                        }`}
                      >
                        {issue.severity}
                      </span>
                    </div>
                    <p className="mt-2 text-sm text-slate-300">
                      {issue.description}
                    </p>
                    <p className="mt-2 text-sm text-emerald-200">
                      <span className="font-semibold">Fix:</span> {issue.fix}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h3 className="flex items-center gap-2 text-base font-semibold text-slate-100">
                <Wrench
                  className="h-5 w-5 text-emerald-300"
                  aria-hidden="true"
                />
                Fixed / Patched Code
              </h3>
              <button
                type="button"
                onClick={() => handleCopyText(result.patchedCode, "patched")}
                aria-label="Copy patched code"
                className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-slate-600 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-100 transition-colors hover:bg-slate-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400"
              >
                {copiedTarget === "patched" ? (
                  <>
                    <Check
                      className="h-4 w-4 text-emerald-300"
                      aria-hidden="true"
                    />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" aria-hidden="true" />
                    Copy
                  </>
                )}
              </button>
            </div>
            <pre className="overflow-x-auto rounded-lg border border-slate-700 bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-100">
              <code>{result.patchedCode}</code>
            </pre>
          </div>

          <div>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h3 className="flex items-center gap-2 text-base font-semibold text-slate-100">
                <FileCode2
                  className="h-5 w-5 text-indigo-300"
                  aria-hidden="true"
                />
                Generated Unit Tests
              </h3>
              <div className="flex items-center gap-2">
                <span className="rounded border border-slate-600 bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-200">
                  {result.unitTests.framework} • {result.unitTests.filename}
                </span>
                <button
                  type="button"
                  onClick={() => handleCopyText(result.unitTests.code, "tests")}
                  aria-label="Copy generated unit tests"
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-slate-600 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-100 transition-colors hover:bg-slate-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400"
                >
                  {copiedTarget === "tests" ? (
                    <>
                      <Check
                        className="h-4 w-4 text-emerald-300"
                        aria-hidden="true"
                      />
                      Copied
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
            <pre className="overflow-x-auto rounded-lg border border-slate-700 bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-100">
              <code>{result.unitTests.code}</code>
            </pre>
          </div>
        </div>
      ) : null}
    </section>
  );
}
