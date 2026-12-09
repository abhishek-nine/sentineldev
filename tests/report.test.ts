import { describe, expect, it } from "vitest";
import { formatAuditReportMarkdown } from "@/lib/report";
import type { AuditResponse } from "@/lib/schemas";

describe("formatAuditReportMarkdown", () => {
  it("formats empty issue lists, general line numbers, and omitted optional fields cleanly", () => {
    const cleanAudit: AuditResponse = {
      summary: "No critical issues detected.",
      overallScore: 98,
      securityIssues: [],
      accessibilityIssues: [],
      patchedCode: "",
      unitTests: {
        framework: "vitest",
        filename: "tests/clean.test.ts",
        code: 'import { expect, it } from "vitest"; it("ok", () => expect(true).toBe(true));',
      },
    };

    const markdown = formatAuditReportMarkdown(cleanAudit);

    expect(markdown).toContain("**Overall Score:** 98 / 100");
    expect(markdown).toContain("## Security Issues (0)");
    expect(markdown).toContain("No security vulnerabilities detected.");
    expect(markdown).toContain("## Accessibility Issues (0)");
    expect(markdown).toContain("No WCAG AA accessibility issues detected.");
    expect(markdown).not.toContain("## Fixed / Patched Code");
    expect(markdown).toContain("tests/clean.test.ts");
  });

  it("renders General location when line is null and omits cweId separator when absent", () => {
    const audit: AuditResponse = {
      summary: "One general configuration issue.",
      overallScore: 76,
      securityIssues: [
        {
          severity: "medium",
          line: null,
          title: "Missing strict input bounds",
          description: "Input length should be bounded.",
          fix: "Add a max-length validator.",
        },
      ],
      accessibilityIssues: [
        {
          wcagRule: "WCAG 1.4.3 Contrast",
          severity: "low",
          description: "Muted label contrast is borderline.",
          fix: "Use a higher-contrast slate shade.",
        },
      ],
      patchedCode: "export const maxLen = 15000;",
      unitTests: {
        framework: "vitest",
        filename: "tests/bounds.test.ts",
        code: "expect(15000).toBeGreaterThan(0);",
      },
    };

    const markdown = formatAuditReportMarkdown(audit);

    expect(markdown).toContain(
      "### [MEDIUM] Missing strict input bounds (General)"
    );
    expect(markdown).toContain("### [LOW] WCAG 1.4.3 Contrast");
    expect(markdown).toContain("## Fixed / Patched Code");
    expect(markdown).toContain("export const maxLen = 15000;");
  });
});
