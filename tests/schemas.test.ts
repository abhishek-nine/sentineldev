import { describe, expect, it } from "vitest";
import {
  AuditRequestSchema,
  AuditResponseSchema,
  MAX_CODE_LENGTH,
  MIN_CODE_LENGTH,
  inferLanguageFromFilename,
  isSafeRawGithubUrl,
} from "@/lib/schemas";

describe("AuditRequestSchema", () => {
  it("accepts a valid trimmed code payload with defaults", () => {
    const result = AuditRequestSchema.safeParse({
      code: "   export function add(a: number, b: number) { return a + b; }   ",
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.code).toBe(
        "export function add(a: number, b: number) { return a + b; }"
      );
      expect(result.data.language).toBe("auto");
      expect(result.data.testFramework).toBe("vitest");
    }
  });

  it("accepts a valid raw GitHub URL without inline code", () => {
    const result = AuditRequestSchema.safeParse({
      githubUrl: "https://raw.githubusercontent.com/vercel/next.js/canary/package.json",
      language: "javascript",
      testFramework: "jest",
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.code).toBeUndefined();
      expect(result.data.githubUrl).toBe(
        "https://raw.githubusercontent.com/vercel/next.js/canary/package.json"
      );
      expect(result.data.language).toBe("javascript");
      expect(result.data.testFramework).toBe("jest");
    }
  });

  it("accepts all supported language and testFramework enum values", () => {
    const languages = ["typescript", "javascript", "python", "html", "auto"] as const;
    const frameworks = ["vitest", "jest", "pytest"] as const;

    for (const language of languages) {
      for (const testFramework of frameworks) {
        const result = AuditRequestSchema.safeParse({
          code: "x".repeat(MIN_CODE_LENGTH),
          language,
          testFramework,
        });
        expect(result.success).toBe(true);
      }
    }
  });

  it("rejects payloads missing both code and githubUrl", () => {
    const emptyResult = AuditRequestSchema.safeParse({});
    expect(emptyResult.success).toBe(false);

    const blankResult = AuditRequestSchema.safeParse({
      code: "   ",
      githubUrl: "",
    });
    expect(blankResult.success).toBe(false);
  });

  it("rejects code shorter than 10 characters after trimming", () => {
    const result = AuditRequestSchema.safeParse({
      code: "   short   ",
    });

    expect(result.success).toBe(false);
  });

  it("rejects oversized code exceeding 15,000 characters", () => {
    const result = AuditRequestSchema.safeParse({
      code: "a".repeat(MAX_CODE_LENGTH + 1),
    });

    expect(result.success).toBe(false);
  });

  it("rejects invalid language or testFramework values", () => {
    const invalidLanguage = AuditRequestSchema.safeParse({
      code: "const value = 42;",
      language: "ruby",
    });
    expect(invalidLanguage.success).toBe(false);

    const invalidFramework = AuditRequestSchema.safeParse({
      code: "const value = 42;",
      testFramework: "mocha",
    });
    expect(invalidFramework.success).toBe(false);
  });

  it("rejects SSRF and non-raw GitHub URLs", () => {
    const maliciousOrDisallowedUrls = [
      "http://localhost:3000/api/secret",
      "http://127.0.0.1:8080/admin",
      "http://169.254.169.254/latest/meta-data/",
      "https://github.com/owner/repo/blob/main/src/index.ts",
      "https://evil.com/https://raw.githubusercontent.com/a/b/c/d.ts",
      "https://raw.githubusercontent.com/",
      "https://raw.githubusercontent.com:8443/owner/repo/main/app.ts",
      "https://user:pass@raw.githubusercontent.com/owner/repo/main/app.ts",
      "http://raw.githubusercontent.com/owner/repo/main/app.ts",
    ];

    for (const url of maliciousOrDisallowedUrls) {
      expect(isSafeRawGithubUrl(url)).toBe(false);
      const parsed = AuditRequestSchema.safeParse({ githubUrl: url });
      expect(parsed.success).toBe(false);
    }
  });
});

describe("AuditResponseSchema", () => {
  const validResponse = {
    summary: "One critical SQL injection vulnerability and one missing aria-label.",
    overallScore: 68,
    securityIssues: [
      {
        severity: "critical",
        cweId: "CWE-89",
        line: 14,
        title: "SQL Injection via string interpolation",
        description: "User input is concatenated directly into a SQL query.",
        fix: "Use parameterized queries instead of template interpolation.",
      },
    ],
    accessibilityIssues: [
      {
        wcagRule: "WCAG 4.1.2 Name, Role, Value",
        severity: "high",
        description: "Icon-only button lacks an accessible name.",
        fix: 'Add aria-label="Close modal" to the <button>.',
      },
    ],
    patchedCode:
      'const rows = await db.query("SELECT * FROM users WHERE id = $1", [id]);',
    unitTests: {
      framework: "vitest",
      filename: "tests/query.test.ts",
      code: 'import { describe, it, expect } from "vitest"; describe("q", () => { it("ok", () => expect(1).toBe(1)); });',
    },
  };

  it("validates a well-formed audit response", () => {
    const result = AuditResponseSchema.safeParse(validResponse);
    expect(result.success).toBe(true);
  });

  it("allows nullable line numbers and optional cweId in security issues", () => {
    const { cweId: _omitted, ...issueWithoutCwe } =
      validResponse.securityIssues[0];
    const result = AuditResponseSchema.safeParse({
      ...validResponse,
      securityIssues: [
        {
          ...issueWithoutCwe,
          line: null,
        },
      ],
    });
    expect(result.success).toBe(true);
  });

  it("rejects responses missing patchedCode", () => {
    const { patchedCode: _omitted, ...withoutPatchedCode } = validResponse;
    expect(AuditResponseSchema.safeParse(withoutPatchedCode).success).toBe(
      false
    );
  });

  it("rejects scores outside 0-100 and invalid severities", () => {
    expect(
      AuditResponseSchema.safeParse({ ...validResponse, overallScore: 101 }).success
    ).toBe(false);
    expect(
      AuditResponseSchema.safeParse({ ...validResponse, overallScore: -1 }).success
    ).toBe(false);
    expect(
      AuditResponseSchema.safeParse({
        ...validResponse,
        accessibilityIssues: [
          {
            ...validResponse.accessibilityIssues[0],
            severity: "critical",
          },
        ],
      }).success
    ).toBe(false);
  });
});

describe("inferLanguageFromFilename", () => {
  it("maps supported source file extensions and falls back to auto", () => {
    expect(inferLanguageFromFilename("src/app/page.tsx")).toBe("typescript");
    expect(inferLanguageFromFilename("src/lib/UTIL.TS")).toBe("typescript");
    expect(inferLanguageFromFilename("scripts/app.jsx")).toBe("javascript");
    expect(inferLanguageFromFilename("index.js")).toBe("javascript");
    expect(inferLanguageFromFilename("worker/audit.PY")).toBe("python");
    expect(inferLanguageFromFilename("public/index.html")).toBe("html");
    expect(inferLanguageFromFilename("db/schema.sql")).toBe("auto");
    expect(inferLanguageFromFilename("styles/main.css")).toBe("auto");
  });
});
