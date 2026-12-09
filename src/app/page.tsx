import type { ReactElement } from "react";
import { Header } from "@/components/Header";
import { AboutSection, InfoFooter } from "@/components/InfoFooter";
import { SentinelWorkbench } from "@/components/SentinelWorkbench";

/**
 * Root SentinelDev landing page assembling the header, interactive workbench,
 * informational overview, and semantic footer.
 */
export default function Home(): ReactElement {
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

      <Header />

      <main
        id="main-content"
        tabIndex={-1}
        className="relative mx-auto w-full max-w-7xl flex-1 px-4 py-6 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400 sm:px-6 lg:px-8"
      >
        <SentinelWorkbench />
        <AboutSection />
      </main>

      <InfoFooter />
    </div>
  );
}
