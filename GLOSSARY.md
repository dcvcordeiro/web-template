# Glossary

Terms this codebase uses. Use these words in code, issues and PRs; avoid the listed synonyms.

## Auth

**User**: a person with an account in this app. Owns their data: every user-owned row carries their `userId`.
_Avoid_: member, customer, account (an **account** is Better Auth's link between a user and one sign-in method, e.g. their Google identity).

**Session**: proof that a user is signed in on one device. Lasts 30 days, renewed on use.

**Sign-in method**: a way to prove who you are: **passkey**, **Google**, or **email link**. Each is switched on or off per app in `src/lib/auth/config.ts`.
_Avoid_: provider (except when talking about OAuth specifically), login type.

**Passkey**: a key stored on the user's device (Face ID, Touch ID, a password manager). The everyday sign-in method. Can't create a user; it's added after the first sign-in.

**Email link**: a single-use sign-in link sent by email. Works on preview deployments, where Google can't.
_Avoid_: magic link (Better Auth's plugin name; fine in code that calls the plugin).

**Sign-up**: the moment a new user is created, by any sign-in method. Distinct from **sign-in**, which an existing user can always do.

**Sign-up mode**: the one setting that decides who may sign up: `allowlist` (default), `invite` or `open`.

**Allowlist**: the email addresses allowed to sign up in `allowlist` mode, from `AUTH_ALLOWED_EMAILS`.

**Admin**: a user whose email is in `AUTH_ADMIN_EMAILS`. Can create invitations. There are no other roles.

**Invitation**: permission for one email address to sign up in `invite` mode, created by an admin, expiring after 7 days.
_Avoid_: invite code, invite link (an invitation is tied to an address, not a link).

## Deployments

**Preview**: a Vercel deployment of a branch or PR, at its own URL, with its own Neon database branch.
