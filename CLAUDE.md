# CLAUDE.md

Project: [describe this app in 1–2 sentences: what it does and who uses it]

Built from my web-template: a Next.js PWA used mainly from my phone's home screen.
I'm using these projects to learn, so explain non-obvious decisions briefly when you make them.

## Stack
- Next.js (App Router) + TypeScript (strict)
- Tailwind CSS + shadcn/ui
- Postgres on Neon, accessed via Drizzle ORM
- Better Auth for login (passkeys, Google and email links; sessions stored in Postgres). See `docs/adr/0002-auth-design.md`
- Zod for all input validation
- Serwist for the service worker (PWA)
- Vitest (unit) + Playwright (e2e, mobile viewport)
- Hosted on Vercel; CI on GitHub Actions; package manager: pnpm

## Commands
- `pnpm dev`: run locally (http://localhost:3000)
- `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm test:e2e`
- `pnpm db:generate`: create a migration from schema changes
- `pnpm db:migrate`: apply migrations (Vercel runs this before every build, via `vercel.json`)
- `vercel env pull .env.local`: sync env vars from Vercel

## Structure
- `src/app/(auth)/`: login pages
- `src/app/(app)/<module>/`: one folder per feature area
- `src/modules/<module>/`: logic for that area: `schema.ts`, `queries.ts`, `actions.ts`, `validation.ts`
- `src/db/`: Drizzle client and shared schema exports
- `src/components/ui/`: shadcn components (don't hand-edit unless needed)
- `src/lib/`: shared helpers (utils)
- `src/lib/auth/`: auth: config, `requireSession()`, `authedAction()` / `authedRoute()`
- `.github/workflows/ci.yml`: CI checks

## Rules
- Mobile-first: design for ~390px width first, test at that size.
- Every page, server action and route handler must check the session. No public data.
- Validate every input with Zod on the server, even if the client validates too.
- Database changes always go through a Drizzle migration; never edit the DB by hand.
  Prefer additive changes (add new column first, remove old one in a later PR).
- Never commit secrets. Env vars live in Vercel and `.env.local` (gitignored).
- Prefer Server Components; use Client Components only when interactivity needs it.
- Keep modules independent: a module may import from `src/lib` and `src/db`, not from other modules.
- Write Vitest tests for logic in `src/modules/*`; add a Playwright test for each main user flow.
- Before using a library API you're unsure about, check its current docs.

## Workflow
- Work on a feature branch, never directly on `main`. Changes reach `main` only through a PR.
- Small steps: one logical change per commit, with a clear message.
- Before saying a task is done, run lint, typecheck and tests, and fix failures.
- For new features, propose a plan (files, schema changes, approach) before writing code.
- Ask before: deleting files, changing auth, writing destructive migrations, or touching git history.

## Agent skills

### Issue tracker

Issues are tracked in GitHub Issues (dcvcordeiro/web-template) via the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

Default five-role vocabulary: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `GLOSSARY.md` and `docs/adr/` at the repo root (created lazily). See `docs/agents/domain.md`.
