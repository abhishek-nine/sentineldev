# SentinelDev

AI-powered **Security, WCAG 2.1 AA Accessibility, and Unit Test Auditor** built for **Challenge 4: Developer Tools & AI Engineering** using Next.js (App Router), strict TypeScript, Tailwind CSS, Zod, and the Google Gemini API (`@google/genai`).

## Challenge 4 Alignment

SentinelDev accelerates everyday software engineering workflows by combining three critical code-review gates into a single pass:
1. **Security Auditing**: Detects injection, XSS, auth, and input-validation risks with severity ratings, line references, and remediation guidance.
2. **WCAG 2.1 AA Accessibility Review**: Flags missing semantic markup, accessible names, and ARIA gaps with rule citations and fixes.
3. **Unit Test Synthesis**: Generates ready-to-run unit test suites targeting `vitest`, `jest`, or `pytest`, complete with a one-click accessible copy action.

## Architecture

```text
src/
├── app/
│   ├── api/audit/route.ts   # POST /api/audit (Zod validation, safe GitHub fetch, Gemini call)
│   ├── globals.css          # Dark slate theme tokens, skip link, reduced-motion rules
│   ├── layout.tsx           # Root HTML document & metadata
│   └── page.tsx             # Semantic landing layout (<header> + <main>)
├── components/
│   ├── AuditForm.tsx        # Accessible code/URL input panel & sample loader
│   ├── AuditResults.tsx     # aria-live="polite" results cards & copyable test block
│   └── SentinelWorkbench.tsx# Client state & /api/audit integration
└── lib/
    ├── gemini.ts            # Server-only @google/genai client with structured JSON schema
    ├── sample-code.ts       # Built-in vulnerable HTML/JS sample for instant testing
    └── schemas.ts           # Shared Zod schemas, SSRF URL validator, and strict TS types
tests/
├── audit-api.test.ts        # Mocked API route & Gemini timeout/error tests
├── schemas.test.ts          # Zod validation, payload bounds, and SSRF rejection tests
├── smoke.test.tsx           # App scaffold render check
└── ui.test.tsx              # React Testing Library UI & accessibility tests
```

## Security Practices

- **Server-Only Gemini Access**: `GEMINI_API_KEY` is read strictly on the server inside `src/lib/gemini.ts` and never exposed to client components.
- **Strict Input & Output Validation**: Both incoming requests (`AuditRequestSchema`) and Gemini structured JSON responses (`AuditResponseSchema`) are validated with Zod (`10`–`15,000` character payload limits).
- **SSRF Hardening**: Optional `githubUrl` inputs must strictly start with `https://raw.githubusercontent.com/`, pass `URL` origin/port/credential checks, and are fetched with a `5s` timeout, `redirect: "error"`, and a `15,000`-character cap.
- **HTTP Security Headers**: `next.config.ts` enforces `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, and `Referrer-Policy: strict-origin-when-cross-origin`.
- **WCAG AA Frontend**: Uses semantic landmarks (`<header>`, `<main>`, `<section>`), explicit `<label>` bindings, visible `:focus-visible` outlines, non-color status cues, and `aria-live="polite"` output announcements.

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
