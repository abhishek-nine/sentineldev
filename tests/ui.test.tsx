import { afterEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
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
        "Untrusted URL parameters and rawBio are injected via innerHTML.",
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

  it("renders accessible controls, capability pills, segmented input toggle, and polite results region", () => {
    render(<Home />);

    expect(
      screen.getByRole("link", { name: /skip to main content/i })
    ).toHaveAttribute("href", "#main-content");
    expect(
      screen.getByRole("heading", { level: 1, name: "SentinelDev" })
    ).toBeInTheDocument();
    expect(screen.getByText("OWASP Security")).toBeInTheDocument();
    expect(screen.getByText("WCAG 2.1 AA")).toBeInTheDocument();
    expect(screen.getByText("Auto-Patched & Tested")).toBeInTheDocument();

    // Default mode is Paste Code
    expect(screen.getByLabelText(/code snippet/i)).toBeInTheDocument();
    expect(screen.queryByLabelText(/raw github url/i)).not.toBeInTheDocument();

    // Switch to GitHub Raw URL mode
    fireEvent.click(screen.getByRole("button", { name: /github raw url/i }));
    expect(screen.getByLabelText(/raw github url/i)).toBeInTheDocument();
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
      screen.getByText(/run an audit in three quick steps/i)
    ).toBeInTheDocument();
  });

  it("populates and clears the code textarea using toolbar buttons", () => {
    render(<Home />);

    const textarea = screen.getByLabelText(
      /code snippet/i
    ) as HTMLTextAreaElement;
    const languageSelect = screen.getByLabelText(
      /language/i
    ) as HTMLSelectElement;

    expect(textarea.value).toBe("");

    fireEvent.click(
      screen.getByRole("button", { name: /load vulnerable sample/i })
    );

    expect(textarea.value).toBe(VULNERABLE_SAMPLE_CODE);
    expect(languageSelect.value).toBe("html");

    fireEvent.click(screen.getByRole("button", { name: /clear/i }));
    expect(textarea.value).toBe("");
  });

  it("submits code, switches accessible result tabs, copies patched code & tests, and downloads report", async () => {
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
    expect(screen.getByText("1 Security")).toBeInTheDocument();
    expect(screen.getByText("1 Accessibility")).toBeInTheDocument();
    expect(screen.getByText(MOCK_AUDIT_RESULT.summary)).toBeInTheDocument();

    // Findings tab active by default
    const findingsTab = screen.getByRole("tab", { name: "Findings" });
    const patchedTab = screen.getByRole("tab", { name: "Patched Code" });
    const testsTab = screen.getByRole("tab", { name: "Unit Tests" });

    expect(findingsTab).toHaveAttribute("aria-selected", "true");
    expect(
      screen.getByText("DOM-Based Cross-Site Scripting (XSS)")
    ).toBeInTheDocument();
    expect(screen.getByText("CWE-79")).toBeInTheDocument();
    expect(screen.getByText("Line 14")).toBeInTheDocument();
    expect(
      screen.getByText("WCAG 4.1.2 Name, Role, Value")
    ).toBeInTheDocument();

    // Keyboard ArrowRight switches to Patched Code tab
    fireEvent.keyDown(findingsTab, { key: "ArrowRight" });
    expect(patchedTab).toHaveAttribute("aria-selected", "true");
    expect(screen.getByText(MOCK_AUDIT_RESULT.patchedCode)).toBeInTheDocument();

    const copyPatchedButton = screen.getByRole("button", {
      name: "Copy patched code",
    });
    fireEvent.click(copyPatchedButton);

    await waitFor(() => {
      expect(writeTextMock).toHaveBeenCalledWith(MOCK_AUDIT_RESULT.patchedCode);
      expect(copyPatchedButton).toHaveTextContent("Copied!");
    });

    // Click Unit Tests tab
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
      screen.getByRole("button", { name: /download report \(\.md\)/i })
    );

    expect(createObjectUrlSpy).toHaveBeenCalledTimes(1);
    expect(anchorClickSpy).toHaveBeenCalledTimes(1);
    expect(revokeObjectUrlSpy).toHaveBeenCalledWith("blob:sentineldev-report");

    const reportMarkdown = formatAuditReportMarkdown(MOCK_AUDIT_RESULT);
    expect(reportMarkdown).toContain("CWE-79");
    expect(reportMarkdown).toContain("## Fixed / Patched Code");
    expect(reportMarkdown).toContain(MOCK_AUDIT_RESULT.patchedCode);
  });

  it("shows a validation alert when submitting empty inputs", async () => {
    render(<Home />);

    fireEvent.click(screen.getByRole("button", { name: /audit code/i }));

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(
      /provide either a code snippet or a raw github url/i
    );
  });
});
