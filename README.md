# SentinelDev

AI-powered **Security, WCAG 2.1 AA Accessibility, and Unit Test Auditor** built for **Challenge 4: Developer Tools & AI Engineering** using Next.js (App Router), strict TypeScript, Tailwind CSS, Zod, and the Google Gemini API (`@google/genai`).

- **Live Demo:** https://sentineldev-three.vercel.app

## Challenge 4 Alignment

SentinelDev accelerates everyday software engineering workflows by combining three critical code-review gates into a single pass:
1. **Security Auditing**: Detects injection, XSS, auth, and input-validation risks with severity ratings, line references, and remediation guidance.
2. **WCAG 2.1 AA Accessibility Review**: Flags missing semantic markup, accessible names, and ARIA gaps with rule citations and fixes.
3. **Unit Test Synthesis & Export**: Generates ready-to-run unit test suites targeting `vitest`, `jest`, or `pytest`, with one-click clipboard copy and `.md` report export.

## Architecture

```text
src/
├── app/
│   ├── api/audit/route.ts   # POST /api/audit (rate limit, Zod validation, safe GitHub fetch, Gemini call)
│   ├── globals.css          # Dark slate theme tokens & reduced-motion rules
│   ├── layout.tsx           # Root HTML document & metadata
│   └── page.tsx             # Skip link & semantic landing layout (<header> + <main>)
├── components/
│   ├── AuditForm.tsx        # Accessible code/URL input panel & sample loader
│   ├── AuditResults.tsx     # aria-live="polite" results cards, copy & Markdown report download
│   └── SentinelWorkbench.tsx# Client state & /api/audit integration
└── lib/
    ├── gemini.ts            # Server-only @google/genai client with structured JSON schema
    ├── rate-limit.ts        # In-memory per-IP rate limiter (20 req/min)
    ├── report.ts            # Markdown audit report formatter
    ├── sample-code.ts       # Built-in vulnerable HTML/JS sample for instant testing
    └── schemas.ts           # Shared Zod schemas, SSRF URL validator, and strict TS types
tests/
├── audit-api.test.ts        # Mocked API route, 429 rate-limit, and Gemini timeout/error tests
├── rate-limit.test.ts       # In-memory rate limiter & client IP extraction tests
├── schemas.test.ts          # Zod validation, payload bounds, and SSRF rejection tests
├── smoke.test.tsx           # App scaffold render check
└── ui.test.tsx              # React Testing Library UI, report export, and accessibility tests
```

## Engineering Standards

- **Security** (`next.config.ts`, `src/lib/rate-limit.ts`, `src/lib/schemas.ts`, `src/lib/gemini.ts`):
  - `next.config.ts` disables `X-Powered-By` (`poweredByHeader: false`) and enforces `Strict-Transport-Security`, `Permissions-Policy`, `Content-Security-Policy`, `X-Content-Type-Options`, `X-Frame-Options`, and `Referrer-Policy`.
  - `src/lib/rate-limit.ts` enforces a 20 requests/minute per-IP limit on `POST /api/audit`, returning HTTP `429` with `Retry-After`.
  - `src/lib/schemas.ts` validates requests and Gemini outputs with Zod (`10`–`15,000` char limits) and blocks SSRF by restricting remote fetches to `https://raw.githubusercontent.com/` (`redirect: "error"`, `5s` timeout).
  - `GEMINI_API_KEY` stays strictly server-side in `src/lib/gemini.ts`.
- **Accessibility (WCAG AA)** (`src/app/page.tsx`, `src/components/`):
  - Keyboard-accessible `Skip to main content` link (`sr-only focus:not-sr-only`) targeting `#main-content`.
  - Semantic landmarks (`<header>`, `<main>`, `<section>`), explicit `<label>`/`id` bindings, high-contrast dark slate palette, visible `focus-visible` outlines on all controls, and `aria-live="polite"` results announcements.
- **Testing** (`/tests`):
  - Offline Vitest + React Testing Library suite covering Zod schemas, SSRF rejection, rate limiting, mocked `/api/audit` responses, UI state, clipboard copy, and `.md` report export.

## Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Configure environment variables by copying `.env.example` to `.env.local` and setting your Gemini API key:
   ```bash
   cp .env.example .env.local
   ```
   `.env.local`:
   ```env
   GEMINI_API_KEY=your_gemini_api_key_here
   GEMINI_MODEL=gemini-3.8-flash
   ```

3. Start the development server:
   ```bash
   npm run dev
   ```

## Running Tests & Production Build

Run the offline Vitest unit test suite (`@google/genai` and `fetch` are mocked in tests):
```bash
npm test
```

Run strict TypeScript typechecking and production build:
```bash
npx tsc --noEmit && npm run build
```
