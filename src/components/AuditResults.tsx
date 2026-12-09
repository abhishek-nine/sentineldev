"use client";

import { Download } from "lucide-react";
import {
  memo,
  useCallback,
  useRef,
  type KeyboardEvent,
} from "react";
import {
  PatchedCodePanel,
  UnitTestsPanel,
} from "@/components/AuditCodePreview";
import { AuditIssueList } from "@/components/AuditIssueList";
import {
  AuditErrorBanner,
  AuditLoadingSkeleton,
  AuditResultsTabs,
} from "@/components/AuditResultsControls";
import { AuditResultsEmptyState } from "@/components/AuditResultsEmptyState";
import { AuditScoreSummary } from "@/components/AuditScoreSummary";
import { triggerMarkdownDownload } from "@/lib/report";
import { useAuditResultsState } from "@/lib/use-audit-results-state";
import type { AuditResponse, ResultsTabId } from "@/types/audit";

export interface AuditResultsProps {
  result: AuditResponse | null;
  submittedCode: string;
  isLoading: boolean;
  error: string | null;
  onTrySample: () => void;
  onRetry: () => void;
}

/**
 * Interactive audit results dashboard managing loading states, error recovery,
 * keyboard-accessible tab navigation, severity filters, and Markdown export.
 */
export const AuditResults = memo(function AuditResults({
  result,
  submittedCode,
  isLoading,
  error,
  onTrySample,
  onRetry,
}: AuditResultsProps) {
  const state = useAuditResultsState(result, isLoading);
  const tabRefs = useRef<Record<ResultsTabId, HTMLButtonElement | null>>({
    security: null,
    accessibility: null,
    patched: null,
    tests: null,
  });

  const handleDownloadReport = useCallback((): void => {
    if (result) triggerMarkdownDownload(result);
  }, [result]);

  const handleTabKeyDown = useCallback(
    (event: KeyboardEvent<HTMLButtonElement>, currentIndex: number): void => {
      let nextIndex: number | null = null;
      if (event.key === "ArrowRight") {
        nextIndex = (currentIndex + 1) % state.tabs.length;
      } else if (event.key === "ArrowLeft") {
        nextIndex = (currentIndex - 1 + state.tabs.length) % state.tabs.length;
      } else if (event.key === "Home") {
        nextIndex = 0;
      } else if (event.key === "End") {
        nextIndex = state.tabs.length - 1;
      }

      if (nextIndex !== null) {
        event.preventDefault();
        const nextTab = state.tabs[nextIndex];
        if (nextTab) {
          state.setActiveTab(nextTab.id);
          tabRefs.current[nextTab.id]?.focus();
        }
      }
    },
    [state]
  );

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

      {error ? <AuditErrorBanner error={error} onRetry={onRetry} /> : null}
      {isLoading ? (
        <AuditLoadingSkeleton stepIndex={state.loadingStepIndex} />
      ) : null}
      {!isLoading && !error && !result ? (
        <AuditResultsEmptyState onTrySample={onTrySample} />
      ) : null}

      {!isLoading && result ? (
        <div className="space-y-4">
          <AuditScoreSummary
            overallScore={result.overallScore}
            summary={result.summary}
            severityCounts={state.severityCounts}
            severityFilter={state.severityFilter}
            onToggleSeverity={state.handleToggleSeverity}
            onResetSeverity={state.handleResetSeverity}
          />

          <AuditResultsTabs
            tabs={state.tabs}
            activeTab={state.activeTab}
            tabRefs={tabRefs}
            onSelectTab={state.setActiveTab}
            onTabKeyDown={handleTabKeyDown}
          />

          {state.activeTab === "security" ? (
            <div
              id="panel-security"
              role="tabpanel"
              aria-labelledby="tab-security"
            >
              <AuditIssueList
                kind="security"
                securityIssues={state.filteredSecurityIssues}
                accessibilityIssues={state.filteredAccessibilityIssues}
                severityFilter={state.severityFilter}
                copiedTarget={state.copiedTarget}
                onCopyFix={state.handleCopyText}
              />
            </div>
          ) : null}

          {state.activeTab === "accessibility" ? (
            <div
              id="panel-accessibility"
              role="tabpanel"
              aria-labelledby="tab-accessibility"
            >
              <AuditIssueList
                kind="accessibility"
                securityIssues={state.filteredSecurityIssues}
                accessibilityIssues={state.filteredAccessibilityIssues}
                severityFilter={state.severityFilter}
                copiedTarget={state.copiedTarget}
                onCopyFix={state.handleCopyText}
              />
            </div>
          ) : null}

          {state.activeTab === "patched" ? (
            <PatchedCodePanel
              patchedCode={result.patchedCode}
              submittedCode={submittedCode}
              codeDiffView={state.codeDiffView}
              copiedTarget={state.copiedTarget}
              onChangeDiffView={state.setCodeDiffView}
              onCopyCode={state.handleCopyText}
            />
          ) : null}

          {state.activeTab === "tests" ? (
            <UnitTestsPanel
              unitTests={result.unitTests}
              copiedTarget={state.copiedTarget}
              onCopyCode={state.handleCopyText}
            />
          ) : null}
        </div>
      ) : null}
    </section>
  );
});
