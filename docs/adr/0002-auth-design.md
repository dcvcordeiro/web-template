# Auth: Better Auth with passkeys, Google and email links, and one sign-up gate

Every app built from this template is private by default but ready for more than one user. We use Better Auth with its Drizzle adapter, sessions stored in Postgres. Sign-in methods are **passkey**, **Google** and **email link**, each switchable per app in `src/lib/auth/config.ts`. Who may **sign up** is decided by one setting, the **sign-up mode** (`allowlist` by default, or `invite` or `open`), enforced by one pure function, `canSignUp()`, called from Better Auth's `databaseHooks.user.create.before`. That hook runs for every new user whatever the sign-in method, so no path skips the check. The same function runs before an email link is sent, so the app never emails addresses that can't sign up.

## Decisions

- **Mode in code, emails in env.** The mode is a product decision reviewed in PRs; the allowlist (`AUTH_ALLOWED_EMAILS`) and admins (`AUTH_ADMIN_EMAILS`) are personal data and differ per app, so they stay out of git.
- **Passkeys don't create users.** Better Auth's passkey plugin adds a passkey to an existing user. A user is created through Google or an email link, then prompted to add a passkey.
- **Previews sign in by email link.** Google needs every redirect URL registered exactly, and preview URLs change. The email link is built from the preview's own URL, so it works there unchanged; the Google button is hidden on previews. Each preview has its own Neon branch, so preview sign-ups never touch production users.
- **Google and email link share users.** Both prove the address, so the same email signs in to the same user.
- **Three layers of protection.** `proxy.ts` redirects requests without a session cookie (fast, but only a hint: it doesn't check the database). `requireSession()` checks for real in the `(app)` layout and every page. `authedAction()` / `authedRoute()` check the session and validate input with Zod before any server action or route handler runs.
- **Data scoped by convention.** Every user-owned table has `userId` (foreign key to `user`, deleted with it); every query function takes `userId` first, passed in from the session. Each module tests that one user can't read another's rows.
- **Auth lives in `src/lib/auth` and `src/db`,** not in a module: every module needs `requireSession()` and the `user` table, and modules may only import from `src/lib` and `src/db`.
- **Builds without a database.** The auth instance is created on first use, like `getDb()`, and its env vars are validated then, not at build time.
- **Rate limits in Postgres.** Better Auth's default in-memory counters reset per serverless instance on Vercel.
- **30-day sessions, renewed daily on use, with a 5-minute signed cookie cache.** A home-screen PWA shouldn't ask for a login every week. Trade-off: a revoked session can keep working for up to 5 minutes.

## Considered options

- **GitHub sign-in.** Dropped: not wanted for these apps.
- **`oAuthProxy` for Google on previews.** Rejected for now: OAuth state is stored per database, and each preview has its own Neon branch, so the round trip through production is unproven. Email links already cover previews.
- **Email and password.** Rejected: passkeys plus Google and email links cover every case without storing passwords.
- **Postgres Row-Level Security.** Rejected for now: awkward with the neon-http driver and heavier than the apps need. Revisit if an app holds sensitive shared data.

## Consequences

- Don't create users outside Better Auth, and don't add a sign-in method without making sure `canSignUp()` still applies to it.
- A user removed from the allowlist can still sign in; to revoke access, delete their sessions (and their user if needed).
- An app with sign-up mode `invite` needs at least one email in `AUTH_ADMIN_EMAILS`.
