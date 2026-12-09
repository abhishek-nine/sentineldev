import Image from "next/image";
import type { ReactElement } from "react";

const CAPABILITY_PILLS = [
  "AI-Assisted Security",
  "WCAG 2.1 AA Checks",
  "Patched Code & Tests",
] as const;

/**
 * Top navigation header displaying the SentinelDev brand, value proposition,
 * and core capability badges.
 */
export function Header(): ReactElement {
  return (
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
  );
}
