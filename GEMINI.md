# Hackathon Engineering Standards

## Code Quality & Architecture
- Always use strict TypeScript with explicit types (no `any`).
- Keep code modular: separate UI components (`/components`), utilities (`/lib`), and API routes (`/app/api`).
- Use clear, descriptive naming and concise JSDoc comments for core functions.

## Security
- NEVER hardcode API keys, tokens, or secrets anywhere in the codebase.
- Keep all Gemini API calls strictly server-side using environment variables (`process.env.GEMINI_API_KEY`).
- Validate and sanitize all user inputs and API payloads using Zod.
- Never commit `.env` or `.env.local` files; always maintain a `.env.example`.

## Efficiency
- Keep dependencies minimal and lightweight so the repository stays well under 10 MB.
- Avoid redundant API calls, unnecessary re-renders, and unused packages.

## Testing
- For every utility function, validator, or API route created, write corresponding unit tests in `/tests` using Vitest.
- Mock external Gemini API calls in tests so `npm test` runs fast and reliably offline.

## Accessibility (WCAG AA)
- Use semantic HTML (`<main>`, `<header>`, `<nav>`, `<section>`, `<button>`).
- Include descriptive `aria-label` attributes on icon buttons and `aria-live="polite"` on dynamic AI output regions.
- Ensure full keyboard navigation (`Tab`, `Enter`, `Escape`) and high color contrast.
