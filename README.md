# Web template

A Next.js PWA template: sign-in, a Postgres database and an installable app, ready to build on.
See `CLAUDE.md` for the stack and rules, `GLOSSARY.md` for terms, and `docs/adr/` for the decisions behind them.

## Run it locally

```bash
pnpm install
cp .env.example .env.local   # or: vercel env pull .env.local
pnpm db:migrate
pnpm dev                     # http://localhost:3000
```

The minimum `.env.local` for local work:

- `DATABASE_URL` and `DATABASE_URL_UNPOOLED`: a Neon database (use a dev branch, not production).
- `BETTER_AUTH_SECRET`: `openssl rand -base64 32`
- `AUTH_ALLOWED_EMAILS`: your email.

Without Google keys the Google button is hidden. Without Resend, email links are printed in the terminal running `pnpm dev`: sign in by opening the link from there.

## Auth

How it works and why: `docs/adr/0002-auth-design.md`. Per-app settings live in `src/lib/auth/config.ts`:

- `signUpMode`: who may create an account. `"allowlist"` (default: emails in `AUTH_ALLOWED_EMAILS`), `"invite"` (admins in `AUTH_ADMIN_EMAILS` invite people from Security settings), or `"open"`.
- `methods`: switch passkey, Google and email-link sign-in on or off.

Users sign up with Google or an email link, then add a passkey. Previews sign in by email link only: Google needs each redirect URL registered in advance, and preview URLs change.

### Setting up a new app

1. **Database (Neon via Vercel).** Add the Neon integration to the Vercel project with *preview branches* on, so each preview gets its own database branch. Migrations run on every deploy (`vercel.json`).
2. **Secret.** In Vercel, set `BETTER_AUTH_SECRET` (a different value for Production and Preview).
3. **Who can sign up.** Set `AUTH_ALLOWED_EMAILS` (allowlist mode) or `AUTH_ADMIN_EMAILS` (invite mode).
4. **Google** (if on). In Google Cloud Console, create an OAuth client (type *Web application*) with these redirect URIs:
   - `http://localhost:3000/api/auth/callback/google`
   - `https://<your production domain>/api/auth/callback/google`

   Set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` in Vercel (Production) and `.env.local`.
5. **Email links** (if on). Create a Resend API key and set `RESEND_API_KEY` and `EMAIL_FROM` for Production and Preview. Until you verify a domain in Resend, use `EMAIL_FROM=onboarding@resend.dev`: Resend then delivers only to your own Resend account's address, which is enough while the allowlist is just you.
6. **Custom domain** (optional). Set `BETTER_AUTH_URL=https://your.domain` in Production. Passkeys are tied to the domain they were made on, so pick the domain before adding passkeys.

A deployment missing a required variable fails at its first request with a message listing every missing value.

### Building a feature on top

- Pages under `src/app/(app)/` call `requireSession()`.
- Server actions use `authedAction(zodSchema, fn)`; route handlers use `authedRoute(fn)` (both in `src/lib/auth/guards.ts`).
- A user-owned table gets a `userId` column referencing `user.id` with `onDelete: "cascade"`, and every query function takes `userId` first, passed from the session. Test that one user can't read another's rows.

## Tests

- `pnpm test`: unit tests (Vitest).
- `pnpm test:e2e`: Playwright at phone size. Signed-out tests need no database. The signed-in test runs when you point it at a real database with migrations applied:

  ```bash
  E2E_DATABASE=1 DATABASE_URL=<a throwaway Neon branch> pnpm test:e2e
  ```

  In CI, the e2e job is off until you set the repository variable `RUN_E2E=true`. The signed-in test also needs the secret `E2E_DATABASE_URL`.
