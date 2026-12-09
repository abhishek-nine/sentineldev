"use client";

import {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import {
  Accessibility,
  AlertCircle,
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  FileCode2,
  Info,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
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
  submittedCode: string;
  isLoading: boolean;
  error: string | null;
  onTrySample: () => void;
  onRetry: () => void;
}

type ResultsTabId = "security" | "accessibility" | "patched" | "tests";
type SeverityLevel = "critical" | "high" | "medium" | "low";

const LOADING_STEP_INTERVAL_MS = 1_800;
const COPY_FEEDBACK_DURATION_MS = 2_000;
const DESCRIPTION_COLLAPSE_THRESHOLD = 160;
const SCORE_RING_RADIUS = 26;
const STRONG_SCORE_THRESHOLD = 85;
const MODERATE_SCORE_THRESHOLD = 60;

const LOADING_STEPS = [
  "Scanning for security issues...",
  "Checking accessibility...",
  "Generating fixes and tests...",
] as const;

const SEVERITY_ORDER: readonly SeverityLevel[] = [
  "critical",
  "high",
  "medium",
  "low",
];

const SEVERITY_STYLES: Record<SeverityLevel, string> = {
  critical: "border-rose-400/70 bg-rose-950/70 text-rose-100",
  high: "border-orange-400/70 bg-orange-950/70 text-orange-100",
  medium: "border-amber-400/70 bg-amber-950/70 text-amber-100",
  low: "border-sky-400/70 bg-sky-950/70 text-sky-100",
};

function SeverityIcon({ severity }: { severity: SeverityLevel }) {
  if (severity === "critical") {
    return <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />;
  }
  if (severity === "high") {
    return <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />;
  }
  if (severity === "medium") {
    return <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />;
  }
  return <Info className="h-3.5 w-3.5" aria-hidden="true" />;
}

function getScoreStrokeClass(score: number): string {
  if (score >= STRONG_SCORE_THRESHOLD) return "text-emerald-400";
  if (score >= MODERATE_SCORE_THRESHOLD) return "text-amber-400";
  return "text-rose-400";
}

function getScoreBadgeClass(score: number): string {
  if (score >= STRONG_SCORE_THRESHOLD) {
    return "border-emerald-400/70 bg-emerald-950/70 text-emerald-100";
  }
  if (score >= MODERATE_SCORE_THRESHOLD) {
    return "border-amber-400/70 bg-amber-950/70 text-amber-100";
  }
  return "border-rose-400/70 bg-rose-950/70 text-rose-100";
}

function getScoreLabel(score: number): string {
  if (score >= STRONG_SCORE_THRESHOLD) return "Strong";
  if (score >= MODERATE_SCORE_THRESHOLD) return "Needs Hardening";
  return "Critical Risk";
}

function CollapsibleText({ text }: { text: string }) {
  const [expanded, setExpanded] = useState(false);
  const isLong = text.length > DESCRIPTION_COLLAPSE_THRESHOLD;

  return (
    <div className="mt-2">
      <p className="text-sm leading-relaxed text-slate-200">
        {isLong && !expanded
          ? `${text.slice(0, DESCRIPTION_COLLAPSE_THRESHOLD).trimEnd()}...`
          : text}
      </p>
      {isLong ? (
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          className="mt-1 inline-flex min-h-8 items-center text-xs font-semibold text-blue-300 hover:text-blue-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
        >
          {expanded ? "Show less" : "Show more"}
        </button>
      ) : null}
    </div>
  );
}

/**
 * Interactive audit results dashboard featuring an onboarding empty state,
 * cycling progress loader, circular score ring, severity filter chips,
 * accessible 4-tab view, before/after code toggle, and Markdown export.
 */
export const AuditResults = memo(function AuditResults({
  result,
  submittedCode,
  isLoading,
  error,
  onTrySample,
  onRetry,
}: AuditResultsProps) {
  const [activeTab, setActiveTab] = useState<ResultsTabId>("security");
  const [severityFilter, setSeverityFilter] = useState<SeverityLevel | null>(
    null
  );
  const [codeDiffView, setCodeDiffView] = useState<"after" | "before">("after");
  const [copiedTarget, setCopiedTarget] = useState<string | null>(null);
  const [loadingStepIndex, setLoadingStepIndex] = useState(0);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const tabRefs = useRef<Record<ResultsTabId, HTMLButtonElement | null>>({
    security: null,
    accessibility: null,
    patched: null,
    tests: null,
  });

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!isLoading) {
      setLoadingStepIndex(0);
      return;
    }

    const timer = setInterval(() => {
      setLoadingStepIndex((prev) => (prev + 1) % LOADING_STEPS.length);
    }, LOADING_STEP_INTERVAL_MS);

    return () => clearInterval(timer);
  }, [isLoading]);

  const handleCopyText = useCallback(async (text: string, target: string) => {
    if (!text) {
      return;
    }

    try {
      await navigator.clipboard.writeText(text);
      if (copyTimerRef.current !== null) {
        clearTimeout(copyTimerRef.current);
      }
      setCopiedTarget(target);
      copyTimerRef.current = setTimeout(() => {
        setCopiedTarget((current) => (current === target ? null : current));
        copyTimerRef.current = null;
      }, COPY_FEEDBACK_DURATION_MS);
    } catch {
      setCopiedTarget(null);
    }
  }, []);

  const handleDownloadReport = useCallback(() => {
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
  }, [result]);

  const tabs = useMemo<ReadonlyArray<{ id: ResultsTabId; label: string }>>(
    () => [
      {
        id: "security",
        label: result
          ? `Security (${result.securityIssues.length})`
          : "Security",
      },
      {
        id: "accessibility",
        label: result
          ? `Accessibility (${result.accessibilityIssues.length})`
          : "Accessibility",
      },
      { id: "patched", label: "Patched Code" },
      { id: "tests", label: "Tests" },
    ],
    [result]
  );

  const handleTabKeyDown = useCallback(
    (event: KeyboardEvent<HTMLButtonElement>, currentIndex: number) => {
      let nextIndex: number | null = null;
      if (event.key === "ArrowRight") {
        nextIndex = (currentIndex + 1) % tabs.length;
      } else if (event.key === "ArrowLeft") {
        nextIndex = (currentIndex - 1 + tabs.length) % tabs.length;
      } else if (event.key === "Home") {
        nextIndex = 0;
      } else if (event.key === "End") {
        nextIndex = tabs.length - 1;
      }

      if (nextIndex !== null) {
        event.preventDefault();
        const nextTab = tabs[nextIndex];
        if (nextTab) {
          setActiveTab(nextTab.id);
          tabRefs.current[nextTab.id]?.focus();
        }
      }
    },
    [tabs]
  );

  const severityCounts = useMemo<Record<SeverityLevel, number>>(() => {
    const counts: Record<SeverityLevel, number> = {
      critical: 0,
      high: 0,
      medium: 0,
      low: 0,
    };

    if (!result) {
      return counts;
    }

    for (const issue of result.securityIssues) {
      counts[issue.severity] += 1;
    }
    for (const issue of result.accessibilityIssues) {
      counts[issue.severity] += 1;
    }

    return counts;
  }, [result]);

  const filteredSecurityIssues = useMemo<SecurityIssue[]>(
    () =>
      result
        ? result.securityIssues.filter(
            (issue) => !severityFilter || issue.severity === severityFilter
          )
        : [],
    [result, severityFilter]
  );

  const filteredAccessibilityIssues = useMemo<AccessibilityIssue[]>(
    () =>
      result
        ? result.accessibilityIssues.filter(
            (issue) => !severityFilter || issue.severity === severityFilter
          )
        : [],
    [result, severityFilter]
  );

  const { clampedScore, ringRadius, ringCircumference, ringDashOffset } =
    useMemo(() => {
      const score = result
        ? Math.max(0, Math.min(100, result.overallScore))
        : 0;
      const circumference = 2 * Math.PI * SCORE_RING_RADIUS;
      return {
        clampedScore: score,
        ringRadius: SCORE_RING_RADIUS,
        ringCircumference: circumference,
        ringDashOffset: circumference - (score / 100) * circumference,
      };
    }, [result]);

  return (
    <section
      aria-labelledby="audit-results-heading"
      aria-live="polite"
      aria-busy={isLoading}
      className="rounded-xl border border-slate-800 bg-slate-900/80 p-4 shadow-lg sm:p-6"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2
          id="audit-results-heading"
          className="text-sm font-semibold uppercase tracking-wider text-slate-200"
        >
          Audit Results
        </h2>

        {result && !isLoading ? (
          <button
            type="button"
            onClick={handleDownloadReport}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-100 transition-colors duration-150 hover:bg-slate-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Export Markdown report
          </button>
        ) : null}
      </div>

      {error ? (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-xl border border-rose-500/70 bg-rose-950/60 p-4 text-sm text-rose-100 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle
              className="mt-0.5 h-5 w-5 shrink-0 text-rose-300"
              aria-hidden="true"
            />
            <div>
              <p className="font-semibold">Audit could not be completed</p>
              <p className="mt-1 text-rose-200">{error}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-rose-400/60 bg-rose-900/70 px-3.5 py-2 text-xs font-semibold text-white transition-colors duration-150 hover:bg-rose-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-300"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Retry
          </button>
        </div>
      ) : null}

      {isLoading ? (
        <div className="space-y-4 rounded-xl border border-slate-800 bg-slate-950/80 p-6">
          <p
            aria-live="polite"
            className="text-sm font-medium text-blue-200"
          >
            {LOADING_STEPS[loadingStepIndex]}
          </p>
          <div className="space-y-3" aria-hidden="true">
            <div className="h-14 w-full animate-pulse rounded-lg bg-slate-800/90" />
            <div className="h-24 w-full animate-pulse rounded-lg bg-slate-800/90" />
            <div className="h-24 w-full animate-pulse rounded-lg bg-slate-800/90" />
          </div>
        </div>
      ) : null}

      {!isLoading && !error && !result ? (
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
            <li className="flex items-start gap-3 rounded-lg border border-slate-800 bg-slate-900/70 p-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-600/20 text-xs font-semibold text-blue-300">
                1
              </span>
              <div>
                <p className="text-sm font-medium text-slate-100">
                  Paste code or import a GitHub repo
                </p>
                <p className="text-xs text-slate-300">
                  Supports TypeScript, JavaScript, Python, and HTML.
                </p>
              </div>
            </li>
            <li className="flex items-start gap-3 rounded-lg border border-slate-800 bg-slate-900/70 p-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-600/20 text-xs font-semibold text-blue-300">
                2
              </span>
              <div>
                <p className="text-sm font-medium text-slate-100">
                  Run the AI audit
                </p>
                <p className="text-xs text-slate-300">
                  Inspect CWE findings, WCAG rules, and severity filters.
                </p>
              </div>
            </li>
            <li className="flex items-start gap-3 rounded-lg border border-slate-800 bg-slate-900/70 p-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-600/20 text-xs font-semibold text-blue-300">
                3
              </span>
              <div>
                <p className="text-sm font-medium text-slate-100">
                  Copy patched code &amp; unit tests
                </p>
                <p className="text-xs text-slate-300">
                  Compare before/after fixes and export a Markdown report.
                </p>
              </div>
            </li>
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
      ) : null}

      {!isLoading && result ? (
        <div className="space-y-4">
          <div className="flex flex-col gap-4 rounded-xl border border-slate-800 bg-slate-950/80 p-4 sm:flex-row sm:items-center">
            <div className="flex shrink-0 items-center gap-3">
              <div className="relative flex h-16 w-16 items-center justify-center">
                <svg
                  className="-rotate-90 h-16 w-16"
                  viewBox="0 0 64 64"
                  aria-hidden="true"
                >
                  <circle
                    cx="32"
                    cy="32"
                    r={ringRadius}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="6"
                    className="text-slate-800"
                  />
                  <circle
                    cx="32"
                    cy="32"
                    r={ringRadius}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="6"
                    strokeLinecap="round"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={ringDashOffset}
                    className={getScoreStrokeClass(clampedScore)}
                  />
                </svg>
                <span className="absolute text-sm font-bold tabular-nums text-slate-100">
                  {clampedScore}
                </span>
              </div>
              <div>
                <p className="text-xs font-medium text-slate-300">
                  Score: {clampedScore} / 100
                </p>
                <span
                  className={`mt-1 inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getScoreBadgeClass(
                    clampedScore
                  )}`}
                >
                  {getScoreLabel(clampedScore)}
                </span>
              </div>
            </div>

            <p className="max-w-[72ch] text-sm leading-relaxed text-slate-200">
              {result.summary}
            </p>
          </div>

          <div
            role="group"
            aria-label="Filter findings by severity"
            className="flex flex-wrap items-center gap-2"
          >
            {SEVERITY_ORDER.map((severity) => {
              const isSelected = severityFilter === severity;
              const count = severityCounts[severity];
              return (
                <button
                  key={severity}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() =>
                    setSeverityFilter((prev) =>
                      prev === severity ? null : severity
                    )
                  }
                  className={`inline-flex min-h-11 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold capitalize transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400 ${
                    isSelected
                      ? SEVERITY_STYLES[severity]
                      : "border-slate-800 bg-slate-950 text-slate-200 hover:bg-slate-800"
                  }`}
                >
                  <SeverityIcon severity={severity} />
                  <span>
                    {severity}: {count}
                  </span>
                </button>
              );
            })}
            {severityFilter ? (
              <button
                type="button"
                onClick={() => setSeverityFilter(null)}
                className="inline-flex min-h-11 items-center rounded-lg px-2.5 py-1.5 text-xs font-medium text-blue-300 hover:text-blue-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
              >
                Show all
              </button>
            ) : null}
          </div>

          <div
            role="tablist"
            aria-label="Audit result views"
            className="flex flex-wrap gap-2 border-b border-slate-800 pb-3"
          >
            {tabs.map((tab, index) => {
              const isSelected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  ref={(el) => {
                    tabRefs.current[tab.id] = el;
                  }}
                  id={`tab-${tab.id}`}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  aria-controls={`panel-${tab.id}`}
                  tabIndex={isSelected ? 0 : -1}
                  onClick={() => setActiveTab(tab.id)}
                  onKeyDown={(event) => handleTabKeyDown(event, index)}
                  className={`min-h-11 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400 ${
                    isSelected
                      ? "border border-blue-500/60 bg-blue-600/20 text-blue-200"
                      : "border border-slate-800 bg-slate-950 text-slate-300 hover:bg-slate-800 hover:text-white"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {activeTab === "security" ? (
            <div
              id="panel-security"
              role="tabpanel"
              aria-labelledby="tab-security"
            >
              {filteredSecurityIssues.length === 0 ? (
                <p className="flex items-center gap-2 rounded-lg border border-emerald-500/40 bg-emerald-950/40 px-4 py-3 text-sm text-emerald-100">
                  <CheckCircle2
                    className="h-4 w-4 shrink-0"
                    aria-hidden="true"
                  />
                  {severityFilter
                    ? `No ${severityFilter} security issues found.`
                    : "No security vulnerabilities detected."}
                </p>
              ) : (
                <ul className="space-y-3">
                  {filteredSecurityIssues.map((issue, index) => {
                    const fixCopyId = `sec-fix-${index}`;
                    return (
                      <li
                        key={`${issue.title}-${index}`}
                        className="rounded-xl border border-slate-800 bg-slate-950/90 p-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h3 className="text-sm font-semibold text-slate-100">
                            {issue.title}
                          </h3>
                          <div className="flex flex-wrap items-center gap-2">
                            {issue.cweId ? (
                              <span className="rounded border border-slate-700 bg-slate-800 px-2 py-0.5 text-xs font-semibold text-slate-200">
                                {issue.cweId}
                              </span>
                            ) : null}
                            <span className="rounded border border-slate-700 bg-slate-800 px-2 py-0.5 text-xs font-medium text-slate-200">
                              {issue.line !== null
                                ? `Line ${issue.line}`
                                : "General"}
                            </span>
                            <span
                              className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-xs font-semibold uppercase ${
                                SEVERITY_STYLES[issue.severity]
                              }`}
                            >
                              <SeverityIcon severity={issue.severity} />
                              {issue.severity}
                            </span>
                          </div>
                        </div>

                        <CollapsibleText text={issue.description} />

                        <div className="mt-3 flex flex-col gap-2 rounded-lg border border-slate-800 bg-slate-900/70 p-3 sm:flex-row sm:items-start sm:justify-between">
                          <p className="text-sm text-emerald-200">
                            <span className="font-semibold">Fix:</span>{" "}
                            {issue.fix}
                          </p>
                          <button
                            type="button"
                            onClick={() => handleCopyText(issue.fix, fixCopyId)}
                            aria-label={`Copy fix for ${issue.title}`}
                            className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-100 transition-colors duration-150 hover:bg-slate-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
                          >
                            {copiedTarget === fixCopyId ? (
                              <>
                                <Check
                                  className="h-3.5 w-3.5 text-emerald-300"
                                  aria-hidden="true"
                                />
                                Copied!
                              </>
                            ) : (
                              <>
                                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                                Copy Fix
                              </>
                            )}
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          ) : null}

          {activeTab === "accessibility" ? (
            <div
              id="panel-accessibility"
              role="tabpanel"
              aria-labelledby="tab-accessibility"
            >
              {filteredAccessibilityIssues.length === 0 ? (
                <p className="flex items-center gap-2 rounded-lg border border-emerald-500/40 bg-emerald-950/40 px-4 py-3 text-sm text-emerald-100">
                  <CheckCircle2
                    className="h-4 w-4 shrink-0"
                    aria-hidden="true"
                  />
                  {severityFilter
                    ? `No ${severityFilter} accessibility issues found.`
                    : "No WCAG AA accessibility issues detected."}
                </p>
              ) : (
                <ul className="space-y-3">
                  {filteredAccessibilityIssues.map((issue, index) => {
                    const fixCopyId = `a11y-fix-${index}`;
                    return (
                      <li
                        key={`${issue.wcagRule}-${index}`}
                        className="rounded-xl border border-slate-800 bg-slate-950/90 p-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h3 className="flex items-center gap-1.5 text-sm font-semibold text-slate-100">
                            <Accessibility
                              className="h-4 w-4 text-blue-300"
                              aria-hidden="true"
                            />
                            {issue.wcagRule}
                          </h3>
                          <span
                            className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-xs font-semibold uppercase ${
                              SEVERITY_STYLES[issue.severity]
                            }`}
                          >
                            <SeverityIcon severity={issue.severity} />
                            {issue.severity}
                          </span>
                        </div>

                        <CollapsibleText text={issue.description} />

                        <div className="mt-3 flex flex-col gap-2 rounded-lg border border-slate-800 bg-slate-900/70 p-3 sm:flex-row sm:items-start sm:justify-between">
                          <p className="text-sm text-emerald-200">
                            <span className="font-semibold">Fix:</span>{" "}
                            {issue.fix}
                          </p>
                          <button
                            type="button"
                            onClick={() => handleCopyText(issue.fix, fixCopyId)}
                            aria-label={`Copy fix for ${issue.wcagRule}`}
                            className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-100 transition-colors duration-150 hover:bg-slate-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
                          >
                            {copiedTarget === fixCopyId ? (
                              <>
                                <Check
                                  className="h-3.5 w-3.5 text-emerald-300"
                                  aria-hidden="true"
                                />
                                Copied!
                              </>
                            ) : (
                              <>
                                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                                Copy Fix
                              </>
                            )}
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          ) : null}

          {activeTab === "patched" ? (
            <div
              id="panel-patched"
              role="tabpanel"
              aria-labelledby="tab-patched"
            >
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-100">
                  <Wrench
                    className="h-4 w-4 text-emerald-300"
                    aria-hidden="true"
                  />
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
                        onClick={() => setCodeDiffView("after")}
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
                        onClick={() => setCodeDiffView("before")}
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
                    onClick={() =>
                      handleCopyText(
                        codeDiffView === "before" && submittedCode
                          ? submittedCode
                          : result.patchedCode,
                        "patched"
                      )
                    }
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
                <code>
                  {codeDiffView === "before" && submittedCode
                    ? submittedCode
                    : result.patchedCode}
                </code>
              </pre>
            </div>
          ) : null}

          {activeTab === "tests" ? (
            <div id="panel-tests" role="tabpanel" aria-labelledby="tab-tests">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-100">
                  <FileCode2
                    className="h-4 w-4 text-blue-300"
                    aria-hidden="true"
                  />
                  Generated Unit Tests
                </h3>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-200">
                    {result.unitTests.framework} • {result.unitTests.filename}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      handleCopyText(result.unitTests.code, "tests")
                    }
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
                <code>{result.unitTests.code}</code>
              </pre>
            </div>
          ) : null}
        </div>
      ) : null}
    </section>
  );
});
