import { Shield } from "lucide-react";
import { SentinelWorkbench } from "@/components/SentinelWorkbench";

const CAPABILITY_PILLS = [
  "OWASP Security",
  "WCAG 2.1 AA",
  "Auto-Patched & Tested",
] as const;

export default function Home() {
  return (
    <div className="relative min-h-screen overflow-x-hidden bg-slate-950 text-slate-100">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[420px] bg-[radial-gradient(ellipse_at_top,rgba(56,189,248,0.14),rgba(99,102,241,0.08)_45%,transparent_75%)]"
      />

      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-sky-600 focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-white focus:outline-2 focus:outline-offset-2 focus:outline-sky-300"
      >
        Skip to main content
      </a>

      <header className="relative border-b border-slate-800/80 bg-slate-950/80 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-sky-400/40 bg-sky-500/15 text-sky-300 shadow-sm shadow-sky-500/10">
              <Shield className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-lg font-semibold tracking-tight text-slate-100 sm:text-xl">
                SentinelDev
              </h1>
              <p className="text-xs text-slate-300 sm:text-sm">
                Instant security, accessibility, and test-suite verification for
                modern codebases.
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
                className="rounded-full border border-slate-800 bg-slate-900/80 px-2.5 py-1 text-xs font-medium text-slate-200"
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
        className="relative mx-auto max-w-7xl px-4 py-6 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 sm:px-6 lg:px-8"
      >
        <SentinelWorkbench />
      </main>
    </div>
  );
}
