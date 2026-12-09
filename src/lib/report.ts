import type { AuditResponse } from "./schemas";

/**
 * Formats an `AuditResponse` into a clean, downloadable Markdown report.
 */
export function formatAuditReportMarkdown(result: AuditResponse): string {
  const lines: string[] = [
    "# SentinelDev Audit Report",
    "",
    `**Overall Score:** ${result.overallScore} / 100`,
    "",
    "## Executive Summary",
    "",
    result.summary,
    "",
    `## Security Issues (${result.securityIssues.length})`,
    "",
  ];

  if (result.securityIssues.length === 0) {
    lines.push("No security vulnerabilities detected.", "");
  } else {
    for (const issue of result.securityIssues) {
      const location = issue.line !== null ? `Line ${issue.line}` : "General";
      const cweLabel = issue.cweId ? ` • ${issue.cweId}` : "";
      lines.push(
        `### [${issue.severity.toUpperCase()}${cweLabel}] ${issue.title} (${location})`,
        "",
        issue.description,
        "",
        `**Fix:** ${issue.fix}`,
        ""
      );
    }
  }

  lines.push(`## Accessibility Issues (${result.accessibilityIssues.length})`, "");

  if (result.accessibilityIssues.length === 0) {
    lines.push("No WCAG AA accessibility issues detected.", "");
  } else {
    for (const issue of result.accessibilityIssues) {
      lines.push(
        `### [${issue.severity.toUpperCase()}] ${issue.wcagRule}`,
        "",
        issue.description,
        "",
        `**Fix:** ${issue.fix}`,
        ""
      );
    }
  }

  if (result.patchedCode.trim().length > 0) {
    lines.push(
      "## Fixed / Patched Code",
      "",
      "```",
      result.patchedCode,
      "```",
      ""
    );
  }

  lines.push(
    "## Generated Unit Tests",
    "",
    `- **Framework:** ${result.unitTests.framework}`,
    `- **Filename:** \`${result.unitTests.filename}\``,
    "",
    "```",
    result.unitTests.code,
    "```",
    ""
  );

  return lines.join("\n");
}
