import {
  Accessibility,
  ExternalLink,
  FileCode2,
  ShieldAlert,
} from "lucide-react";
import type { ReactElement } from "react";

const FEATURE_CARDS = [
  {
    title: "Security",
    description: "OWASP risks with CWE IDs and secure fixes.",
    Icon: ShieldAlert,
    iconColorClass: "text-rose-300",
  },
  {
    title: "Accessibility",
    description: "WCAG 2.1 AA checks with fix suggestions.",
    Icon: Accessibility,
    iconColorClass: "text-blue-300",
  },
  {
    title: "Tests",
    description: "Auto-generated unit tests for Vitest, Jest or Pytest.",
    Icon: FileCode2,
    iconColorClass: "text-emerald-300",
  },
] as const;

/**
 * Compact informational overview section rendered below the main audit workbench.
 */
export function AboutSection(): ReactElement {
  return (
    <section
      aria-labelledby="about-sentineldev-heading"
      className="mt-8 border-t border-slate-800/80 pt-6"
    >
      <div className="max-w-3xl">
        <h2
          id="about-sentineldev-heading"
          className="text-base font-semibold text-slate-100"
        >
          What SentinelDev is for
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-300">
          SentinelDev is an AI developer tool that reviews code for security
          risks, accessibility gaps and missing tests, so teams catch problems
          before they ship. Built for developers, students and code reviewers.
        </p>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
        {FEATURE_CARDS.map(({ title, description, Icon, iconColorClass }) => (
          <article
            key={title}
            className="rounded-xl border border-slate-800 bg-slate-900/70 p-4"
          >
            <div className="flex items-center gap-2">
              <Icon
                className={`h-4 w-4 shrink-0 ${iconColorClass}`}
                aria-hidden="true"
              />
              <h3 className="text-sm font-semibold text-slate-100">{title}</h3>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
              {description}
            </p>
          </article>
        ))}
      </div>

      <p className="mt-3 text-xs text-slate-300">
        Supports: TypeScript, JavaScript, Python, HTML. Up to 15,000 characters
        per audit.
      </p>
    </section>
  );
}

/**
 * Semantic page footer with hackathon attribution, privacy statement,
 * and accessible GitHub repository link.
 */
export function InfoFooter(): ReactElement {
  return (
    <footer className="relative border-t border-slate-800 bg-slate-950/90">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-5 text-xs text-slate-300 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
        <div className="space-y-1">
          <p className="font-medium text-slate-200">
            Built for PromptWars x Rungta University, Challenge 4: Developer
            Tools &amp; AI Engineering.
          </p>
          <p>
            Built with Google Antigravity and Gemini. Your code is analysed for
            the audit and never stored.
          </p>
        </div>

        <a
          href="https://github.com/abhishek-nine/sentineldev"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="SentinelDev GitHub repository (opens in a new tab)"
          className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-100 transition-colors duration-150 hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
        >
          <span>GitHub Repository</span>
          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
        </a>
      </div>
    </footer>
  );
}
