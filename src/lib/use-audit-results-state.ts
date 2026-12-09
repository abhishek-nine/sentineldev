"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  COPY_FEEDBACK_DURATION_MS,
  LOADING_STEP_INTERVAL_MS,
  LOADING_STEPS,
} from "@/lib/constants";
import type {
  AccessibilityIssue,
  AuditResponse,
  CodeDiffView,
  ResultsTabId,
  SecurityIssue,
  SeverityLevel,
} from "@/types/audit";

/**
 * Encapsulates tab selection, severity filtering, cycling loading steps,
 * and clipboard feedback timer management for `AuditResults`.
 */
export function useAuditResultsState(
  result: AuditResponse | null,
  isLoading: boolean
) {
  const [activeTab, setActiveTab] = useState<ResultsTabId>("security");
  const [severityFilter, setSeverityFilter] = useState<SeverityLevel | null>(
    null
  );
  const [codeDiffView, setCodeDiffView] = useState<CodeDiffView>("after");
  const [copiedTarget, setCopiedTarget] = useState<string | null>(null);
  const [loadingStepIndex, setLoadingStepIndex] = useState(0);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) clearTimeout(copyTimerRef.current);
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

  const handleCopyText = useCallback(
    async (text: string, target: string): Promise<void> => {
      if (!text) return;
      try {
        await navigator.clipboard.writeText(text);
        if (copyTimerRef.current !== null) clearTimeout(copyTimerRef.current);
        setCopiedTarget(target);
        copyTimerRef.current = setTimeout(() => {
          setCopiedTarget((current) => (current === target ? null : current));
          copyTimerRef.current = null;
        }, COPY_FEEDBACK_DURATION_MS);
      } catch {
        setCopiedTarget(null);
      }
    },
    []
  );

  const handleToggleSeverity = useCallback((severity: SeverityLevel): void => {
    setSeverityFilter((prev) => (prev === severity ? null : severity));
  }, []);

  const handleResetSeverity = useCallback((): void => {
    setSeverityFilter(null);
  }, []);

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

  const severityCounts = useMemo<Record<SeverityLevel, number>>(() => {
    const counts: Record<SeverityLevel, number> = {
      critical: 0,
      high: 0,
      medium: 0,
      low: 0,
    };
    if (!result) return counts;
    for (const issue of result.securityIssues) counts[issue.severity] += 1;
    for (const issue of result.accessibilityIssues) counts[issue.severity] += 1;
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

  return {
    activeTab,
    setActiveTab,
    severityFilter,
    codeDiffView,
    setCodeDiffView,
    copiedTarget,
    loadingStepIndex,
    tabs,
    severityCounts,
    filteredSecurityIssues,
    filteredAccessibilityIssues,
    handleCopyText,
    handleToggleSeverity,
    handleResetSeverity,
  };
}
