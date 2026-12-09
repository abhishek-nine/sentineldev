"use client";

import { AlertTriangle, RotateCcw } from "lucide-react";
import type { KeyboardEvent, ReactElement, RefObject } from "react";
import { LOADING_STEPS } from "@/lib/constants";
import type { ResultsTabId } from "@/types/audit";

/**
 * Inline error banner with Retry action for failed audit requests.
 */
export function AuditErrorBanner({
  error,
  onRetry,
}: {
  error: string;
  onRetry: () => void;
}): ReactElement {
  return (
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
  );
}

/**
 * Animated skeleton loader with cycling `aria-live="polite"` progress status.
 */
export function AuditLoadingSkeleton({
  stepIndex,
}: {
  stepIndex: number;
}): ReactElement {
  return (
    <div className="space-y-4 rounded-xl border border-slate-800 bg-slate-950/80 p-6">
      <p aria-live="polite" className="text-sm font-medium text-blue-200">
        {LOADING_STEPS[stepIndex]}
      </p>
      <div className="space-y-3" aria-hidden="true">
        <div className="h-14 w-full animate-pulse rounded-lg bg-slate-800/90" />
        <div className="h-24 w-full animate-pulse rounded-lg bg-slate-800/90" />
        <div className="h-24 w-full animate-pulse rounded-lg bg-slate-800/90" />
      </div>
    </div>
  );
}

export interface AuditResultsTabsProps {
  tabs: ReadonlyArray<{ id: ResultsTabId; label: string }>;
  activeTab: ResultsTabId;
  tabRefs: RefObject<Record<ResultsTabId, HTMLButtonElement | null>>;
  onSelectTab: (tabId: ResultsTabId) => void;
  onTabKeyDown: (
    event: KeyboardEvent<HTMLButtonElement>,
    index: number
  ) => void;
}

/**
 * Keyboard-accessible tablist switching between Security, Accessibility,
 * Patched Code, and Tests result panels.
 */
export function AuditResultsTabs({
  tabs,
  activeTab,
  tabRefs,
  onSelectTab,
  onTabKeyDown,
}: AuditResultsTabsProps): ReactElement {
  return (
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
            onClick={() => onSelectTab(tab.id)}
            onKeyDown={(event) => onTabKeyDown(event, index)}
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
  );
}
