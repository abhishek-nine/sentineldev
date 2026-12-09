import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SentinelDev | AI Security, Accessibility & Test Auditor",
  description:
    "Audit code for OWASP security risks, WCAG 2.1 AA accessibility gaps, and auto-generated unit tests powered by Gemini.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-slate-950 text-slate-100 antialiased selection:bg-sky-500/30 selection:text-sky-100">
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>
        {children}
      </body>
    </html>
  );
}
