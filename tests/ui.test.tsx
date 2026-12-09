import { afterEach, describe, expect, it, vi } from "vitest";
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import Home from "@/app/page";
import { formatAuditReportMarkdown } from "@/lib/report";
import { VULNERABLE_SAMPLE_CODE } from "@/lib/sample-code";

const MOCK_AUDIT_RESULT = {
  summary:
    "Detected a critical DOM XSS vulnerability and a missing accessible name on an icon button.",
  overallScore: 42,
  securityIssues: [
    {
      severity: "critical" as const,
      cweId: "CWE-79",
      line: 14,
      title: "DOM-Based Cross-Site Scripting (XSS)",
      description:
        "Untrusted URL parameters and rawBio are concatenated directly into innerHTML without escaping or sanitization, which allows attackers to execute arbitrary JavaScript in the victim's browser session.",
      fix: "Use textContent or sanitize HTML before inserting into the DOM.",
    },
  ],
  accessibilityIssues: [
    {
      wcagRule: "WCAG 4.1.2 Name, Role, Value",
      severity: "high" as const,
      description: "Icon-only delete button lacks an accessible name.",
      fix: 'Add aria-label="Delete profile" and aria-hidden="true" on the SVG.',
    },
  ],
  patchedCode:
    '<button id="delete-btn" type="button" aria-label="Delete profile">Delete</button>',
  unitTests: {
    framework: "vitest",
    filename: "tests/profile.test.ts",
    code: 'import { describe, it, expect } from "vitest";\ndescribe("profile", () => { it("escapes bio", () => expect(true).toBe(true)); });',
  },
};

describe("SentinelDev UI", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("renders accessible controls, honest pills, segmented toggle, and empty-state onboarding", () => {
    render(<Home />);

    expect(
      screen.getByRole("link", { name: /skip to main content/i })
    ).toHaveAttribute("href", "#main-content");
    expect(
      screen.getByRole("heading", { level: 1, name: "SentinelDev" })
    ).toBeInTheDocument();
    expect(screen.getByText("AI-Assisted Security")).toBeInTheDocument();
    expect(screen.getByText("WCAG 2.1 AA Checks")).toBeInTheDocument();
    expect(screen.getByText("Patched Code & Tests")).toBeInTheDocument();

    // Default mode is Paste Code
    expect(screen.getByLabelText(/code snippet/i)).toBeInTheDocument();
    expect(
      screen.queryByLabelText(/github repo or raw url/i)
    ).not.toBeInTheDocument();

    // Switch to GitHub Repo mode
    fireEvent.click(screen.getByRole("button", { name: /github repo/i }));
    expect(screen.getByLabelText(/github repo or raw url/i)).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /fetch files/i })
    ).toBeInTheDocument();
    expect(screen.queryByLabelText(/code snippet/i)).not.toBeInTheDocument();

    // Switch back to Paste Code mode
    fireEvent.click(screen.getByRole("button", { name: /paste code/i }));
    expect(screen.getByLabelText(/code snippet/i)).toBeInTheDocument();

    expect(screen.getByLabelText(/language/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/test framework/i)).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /load vulnerable sample/i })
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /clear/i })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /audit code/i })
    ).toBeInTheDocument();

    const resultsHeading = screen.getByRole("heading", {
      name: /audit results/i,
    });
    const resultsSection = resultsHeading.closest("section");
    expect(resultsSection).toHaveAttribute("aria-live", "polite");
    expect(
      screen.getByText(/audit your code in seconds/i)
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /try the sample/i })
    ).toBeInTheDocument();
  });

  it("loads sample via Try the sample, focuses Audit Code, and supports Clear & counter thresholds", () => {
    render(<Home />);

    const textarea = screen.getByLabelText(
      /code snippet/i
    ) as HTMLTextAreaElement;
    const auditButton = screen.getByRole("button", { name: /audit code/i });

    fireEvent.click(screen.getByRole("button", { name: /try the sample/i }));
    expect(textarea.value).toBe(VULNERABLE_SAMPLE_CODE);
    expect(document.activeElement).toBe(auditButton);

    // Near limit amber state (>= 13,000) and over limit red state (> 15,000)
    fireEvent.change(textarea, { target: { value: "a".repeat(13_500) } });
    expect(screen.getByText(/13,500 \/ 15,000/)).toHaveClass("text-amber-300");

    fireEvent.change(textarea, { target: { value: "a".repeat(15_100) } });
    expect(screen.getByText(/15,100 \/ 15,000/)).toHaveClass("text-rose-300");

    fireEvent.click(screen.getByRole("button", { name: /clear/i }));
    expect(textarea.value).toBe("");
  });

  it("submits code, filters by severity, switches 4 tabs, toggles before/after, and exports report", async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(
      new Response(JSON.stringify(MOCK_AUDIT_RESULT), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })
    );
    vi.stubGlobal("fetch", fetchMock);

    const writeTextMock = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: writeTextMock },
      configurable: true,
    });

    render(<Home />);

    fireEvent.click(
      screen.getByRole("button", { name: /load vulnerable sample/i })
    );
    fireEvent.click(screen.getByRole("button", { name: /audit code/i }));

    await waitFor(() => {
      expect(screen.getByText(/score: 42 \/ 100/i)).toBeInTheDocument();
    });

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/audit",
      expect.objectContaining({ method: "POST" })
    );
    expect(screen.getByText(MOCK_AUDIT_RESULT.summary)).toBeInTheDocument();

    // 4 accessible tabs
    const securityTab = screen.getByRole("tab", { name: "Security (1)" });
    const a11yTab = screen.getByRole("tab", { name: "Accessibility (1)" });
    const patchedTab = screen.getByRole("tab", { name: "Patched Code" });
    const testsTab = screen.getByRole("tab", { name: "Tests" });

    expect(securityTab).toHaveAttribute("aria-selected", "true");
    expect(
      screen.getByText("DOM-Based Cross-Site Scripting (XSS)")
    ).toBeInTheDocument();
    expect(screen.getByText("CWE-79")).toBeInTheDocument();
    expect(screen.getByText("Line 14")).toBeInTheDocument();

    // Collapsible long description
    const showMoreBtn = screen.getByRole("button", { name: "Show more" });
    fireEvent.click(showMoreBtn);
    expect(screen.getByRole("button", { name: "Show less" })).toBeInTheDocument();

    // Severity filter chips
    const highChip = screen.getByRole("button", { name: /high: 1/i });
    fireEvent.click(highChip);
    expect(
      screen.getByText(/no high security issues found/i)
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /show all/i }));
    expect(
      screen.getByText("DOM-Based Cross-Site Scripting (XSS)")
    ).toBeInTheDocument();

    // Keyboard ArrowRight switches to Accessibility tab
    fireEvent.keyDown(securityTab, { key: "ArrowRight" });
    expect(a11yTab).toHaveAttribute("aria-selected", "true");
    expect(
      screen.getByText("WCAG 4.1.2 Name, Role, Value")
    ).toBeInTheDocument();

    // ArrowRight again switches to Patched Code tab with Before/After toggle
    fireEvent.keyDown(a11yTab, { key: "ArrowRight" });
    expect(patchedTab).toHaveAttribute("aria-selected", "true");
    expect(screen.getByText(MOCK_AUDIT_RESULT.patchedCode)).toBeInTheDocument();

    const patchedPanel = screen.getByRole("tabpanel");
    fireEvent.click(screen.getByRole("button", { name: /before \(original\)/i }));
    expect(within(patchedPanel).getByText(/renderUserBio/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /after \(patched\)/i }));
    expect(
      within(patchedPanel).getByText(MOCK_AUDIT_RESULT.patchedCode)
    ).toBeInTheDocument();

    const copyPatchedButton = screen.getByRole("button", {
      name: "Copy patched code",
    });
    fireEvent.click(copyPatchedButton);

    await waitFor(() => {
      expect(writeTextMock).toHaveBeenCalledWith(MOCK_AUDIT_RESULT.patchedCode);
      expect(copyPatchedButton).toHaveTextContent("Copied!");
    });

    // Click Tests tab
    fireEvent.click(testsTab);
    expect(testsTab).toHaveAttribute("aria-selected", "true");
    expect(
      screen.getByText(/vitest • tests\/profile\.test\.ts/i)
    ).toBeInTheDocument();

    const copyTestsButton = screen.getByRole("button", {
      name: "Copy generated unit tests",
    });
    fireEvent.click(copyTestsButton);

    await waitFor(() => {
      expect(writeTextMock).toHaveBeenCalledWith(
        MOCK_AUDIT_RESULT.unitTests.code
      );
      expect(copyTestsButton).toHaveTextContent("Copied!");
    });

    const createObjectUrlSpy = vi
      .spyOn(URL, "createObjectURL")
      .mockReturnValue("blob:sentineldev-report");
    const revokeObjectUrlSpy = vi
      .spyOn(URL, "revokeObjectURL")
      .mockImplementation(() => undefined);
    const anchorClickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(() => undefined);

    fireEvent.click(
      screen.getByRole("button", { name: /export markdown report/i })
    );

    expect(createObjectUrlSpy).toHaveBeenCalledTimes(1);
    expect(anchorClickSpy).toHaveBeenCalledTimes(1);
    expect(revokeObjectUrlSpy).toHaveBeenCalledWith("blob:sentineldev-report");

    const reportMarkdown = formatAuditReportMarkdown(MOCK_AUDIT_RESULT);
    expect(reportMarkdown).toContain("CWE-79");
    expect(reportMarkdown).toContain("## Fixed / Patched Code");
    expect(reportMarkdown).toContain(MOCK_AUDIT_RESULT.patchedCode);
  });

  it("shows inline validation error and supports Retry on API failures", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ error: "Temporary server error" }), {
          status: 500,
          headers: { "Content-Type": "application/json" },
        })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify(MOCK_AUDIT_RESULT), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        })
      );
    vi.stubGlobal("fetch", fetchMock);

    render(<Home />);

    fireEvent.click(screen.getByRole("button", { name: /audit code/i }));
    const inlineAlert = await screen.findByRole("alert");
    expect(inlineAlert).toHaveTextContent(
      /provide either a code snippet or a raw github url/i
    );

    fireEvent.click(
      screen.getByRole("button", { name: /load vulnerable sample/i })
    );
    fireEvent.click(screen.getByRole("button", { name: /audit code/i }));

    const retryButton = await screen.findByRole("button", { name: /retry/i });
    expect(screen.getByText("Temporary server error")).toBeInTheDocument();

    fireEvent.click(retryButton);
    await waitFor(() => {
      expect(screen.getByText(/score: 42 \/ 100/i)).toBeInTheDocument();
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("fetches GitHub repo files, auto-detects language, and audits the selected file", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            owner: "abhishek-nine",
            repo: "sentineldev",
            branch: "main",
            files: ["src/app/page.tsx", "scripts/audit.py"],
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        )
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify(MOCK_AUDIT_RESULT), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        })
      );
    vi.stubGlobal("fetch", fetchMock);

    render(<Home />);

    fireEvent.click(screen.getByRole("button", { name: /github repo/i }));
    const repoInput = screen.getByLabelText(/github repo or raw url/i);
    fireEvent.change(repoInput, {
      target: { value: "https://github.com/abhishek-nine/sentineldev" },
    });

    fireEvent.click(screen.getByRole("button", { name: /fetch files/i }));

    const fileSelect = (await screen.findByLabelText(
      /select file to audit/i
    )) as HTMLSelectElement;
    const languageSelect = screen.getByLabelText(
      /language/i
    ) as HTMLSelectElement;

    expect(fileSelect.value).toBe("src/app/page.tsx");
    expect(languageSelect.value).toBe("typescript");

    fireEvent.change(fileSelect, { target: { value: "scripts/audit.py" } });
    expect(languageSelect.value).toBe("python");

    fireEvent.click(screen.getByRole("button", { name: /audit code/i }));

    await waitFor(() => {
      expect(screen.getByText(/score: 42 \/ 100/i)).toBeInTheDocument();
    });

    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      "/api/audit",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({
          githubUrl:
            "https://raw.githubusercontent.com/abhishek-nine/sentineldev/main/scripts/audit.py",
          language: "python",
          testFramework: "vitest",
        }),
      })
    );
  });
});
