"use client";

import { useMemo, type ReactElement } from "react";
import { SeverityIcon } from "@/components/SeverityBadge";
import {
  MODERATE_SCORE_THRESHOLD,
  SCORE_RING_RADIUS,
  SEVERITY_ORDER,
  SEVERITY_STYLES,
  STRONG_SCORE_THRESHOLD,
} from "@/lib/constants";
import type { SeverityLevel } from "@/types/audit";

export interface AuditScoreSummaryProps {
  overallScore: number;
  summary: string;
  severityCounts: Record<SeverityLevel, number>;
  severityFilter: SeverityLevel | null;
  onToggleSeverity: (severity: SeverityLevel) => void;
  onResetSeverity: () => void;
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

/**
 * Displays the circular audit score ring, risk badge, executive summary,
 * and clickable severity filter chips.
 */
export function AuditScoreSummary({
  overallScore,
  summary,
  severityCounts,
  severityFilter,
  onToggleSeverity,
  onResetSeverity,
}: AuditScoreSummaryProps): ReactElement {
  const { clampedScore, ringCircumference, ringDashOffset } = useMemo(() => {
    const score = Math.max(0, Math.min(100, overallScore));
    const circumference = 2 * Math.PI * SCORE_RING_RADIUS;
    return {
      clampedScore: score,
      ringCircumference: circumference,
      ringDashOffset: circumference - (score / 100) * circumference,
    };
  }, [overallScore]);

  return (
    <>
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
                r={SCORE_RING_RADIUS}
                fill="none"
                stroke="currentColor"
                strokeWidth="6"
                className="text-slate-800"
              />
              <circle
                cx="32"
                cy="32"
                r={SCORE_RING_RADIUS}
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
          {summary}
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
              onClick={() => onToggleSeverity(severity)}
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
            onClick={onResetSeverity}
            className="inline-flex min-h-11 items-center rounded-lg px-2.5 py-1.5 text-xs font-medium text-blue-300 hover:text-blue-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
          >
            Show all
          </button>
        ) : null}
      </div>
    </>
  );
}
