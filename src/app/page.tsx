import Image from "next/image";
import {
  Accessibility,
  ExternalLink,
  FileCode2,
  ShieldAlert,
} from "lucide-react";
import { SentinelWorkbench } from "@/components/SentinelWorkbench";

const CAPABILITY_PILLS = [
  "AI-Assisted Security",
  "WCAG 2.1 AA Checks",
  "Patched Code & Tests",
] as const;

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

export default function Home() {
  return (
    <div className="relative flex min-h-screen flex-col overflow-x-hidden bg-slate-950 text-slate-100">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[360px] bg-[radial-gradient(ellipse_at_top,rgba(59,130,246,0.14),transparent_70%)]"
      />

      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-blue-600 focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-white focus:outline-2 focus:outline-offset-2 focus:outline-blue-300"
      >
        Skip to main content
      </a>

      <header className="relative border-b border-slate-800 bg-slate-950/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-blue-500/40 bg-blue-500/15 text-blue-300">
              <Image
                src="/logo.png"
                alt="SentinelDev Logo"
                width={36}
                height={36}
                className="h-9 w-9 rounded-lg object-contain"
                priority
              />
            </div>
            <div>
              <h1 className="text-lg font-semibold tracking-tight text-slate-100 sm:text-xl">
                SentinelDev
              </h1>
              <p className="text-sm text-slate-300">
                Spot security risks, fix accessibility gaps, and generate unit
                tests in one pass.
              </p>
            </div>
          </div>

          <ul
            aria-label="Core capabilities"
            className="flex flex-wrap items-center gap-2"
          >
            {CAPABILITY_PILLS.map((pill) => (
              <li
                key={pill}
                className="rounded-full border border-slate-800 bg-slate-900 px-3 py-1 text-xs font-medium text-slate-200"
              >
                {pill}
              </li>
            ))}
          </ul>
        </div>
      </header>

      <main
        id="main-content"
        tabIndex={-1}
        className="relative mx-auto w-full max-w-7xl flex-1 px-4 py-6 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400 sm:px-6 lg:px-8"
      >
        <SentinelWorkbench />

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
              risks, accessibility gaps and missing tests, so teams catch
              problems before they ship. Built for developers, students and code
              reviewers.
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
                  <h3 className="text-sm font-semibold text-slate-100">
                    {title}
                  </h3>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                  {description}
                </p>
              </article>
            ))}
          </div>

          <p className="mt-3 text-xs text-slate-300">
            Supports: TypeScript, JavaScript, Python, HTML. Up to 15,000
            characters per audit.
          </p>
        </section>
      </main>

      <footer className="relative border-t border-slate-800 bg-slate-950/90">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-5 text-xs text-slate-300 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div className="space-y-1">
            <p className="font-medium text-slate-200">
              Built for PromptWars x Rungta University, Challenge 4: Developer
              Tools &amp; AI Engineering.
            </p>
            <p>
              Built with Google Antigravity and Gemini. Your code is analysed
              for the audit and never stored.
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
    </div>
  );
}
