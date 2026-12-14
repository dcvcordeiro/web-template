import type { AuthEnv } from "@/lib/env";
import type { AuthConfig } from "./config";

// Turns the per-app config plus the environment into concrete settings for Better Auth.
// Pure (no I/O), so every deployment situation is unit-tested in settings.test.ts.

export type EmailSender =
  | { kind: "resend"; apiKey: string; from: string }
  // Local development without Resend: the link is printed to the terminal.
  | { kind: "console" };

export type AuthSettings = {
  /** Where this deployment is running. */
  deployment: "production" | "preview" | "local";
  /**
   * The app's URL: a fixed string, or on previews the hosts Better Auth may answer on
   * (a preview is reachable at both its branch URL and its deployment URL).
   */
  baseURL: string | { allowedHosts: string[]; fallback: string; protocol: "https" };
  /** Passkeys are bound to this hostname: a passkey made here only works here. */
  passkeyRpID: string | null;
  google: { clientId: string; clientSecret: string } | null;
  emailLink: EmailSender | null;
  allowedEmails: string[];
  adminEmails: string[];
};

export function resolveAuthSettings(config: AuthConfig, env: AuthEnv): AuthSettings {
  const problems: string[] = [];
  const onVercel = env.VERCEL_ENV === "production" || env.VERCEL_ENV === "preview";
  const deployment = env.VERCEL_ENV === "production" ? "production" : env.VERCEL_ENV === "preview" ? "preview" : "local";

  // --- URL ---
  let baseURL: AuthSettings["baseURL"];
  let host: string;
  if (deployment === "preview") {
    const hosts = [env.VERCEL_BRANCH_URL, env.VERCEL_URL].filter((h): h is string => Boolean(h));
    if (hosts.length === 0) problems.push("VERCEL_URL is missing on a preview deployment");
    host = hosts[0] ?? "localhost";
    baseURL = { allowedHosts: hosts, fallback: `https://${host}`, protocol: "https" };
  } else {
    const url =
      env.BETTER_AUTH_URL ??
      (deployment === "production" && env.VERCEL_PROJECT_PRODUCTION_URL
        ? `https://${env.VERCEL_PROJECT_PRODUCTION_URL}`
        : deployment === "production"
          ? undefined
          : "http://localhost:3000");
    if (!url) problems.push("BETTER_AUTH_URL (or VERCEL_PROJECT_PRODUCTION_URL) is missing in production");
    baseURL = url ?? "http://localhost:3000";
    host = new URL(baseURL).hostname;
  }

  // --- Google: production and local only (preview URLs can't be registered with Google) ---
  let google: AuthSettings["google"] = null;
  if (config.methods.google && deployment !== "preview") {
    if (env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET) {
      google = { clientId: env.GOOGLE_CLIENT_ID, clientSecret: env.GOOGLE_CLIENT_SECRET };
    } else if (onVercel) {
      problems.push("GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET are required while Google sign-in is on");
    }
    // Locally, missing Google keys just hide the button, so `pnpm dev` works without them.
  }

  // --- Email link ---
  let emailLink: AuthSettings["emailLink"] = null;
  if (config.methods.emailLink) {
    if (env.RESEND_API_KEY && env.EMAIL_FROM) {
      emailLink = { kind: "resend", apiKey: env.RESEND_API_KEY, from: env.EMAIL_FROM };
    } else if (onVercel) {
      problems.push("RESEND_API_KEY and EMAIL_FROM are required while email-link sign-in is on");
    } else {
      emailLink = { kind: "console" };
    }
  }

  // --- Sign-up ---
  if (!google && !emailLink && problems.length === 0) {
    // Passkeys can't create a user, so something else must be able to.
    problems.push(
      deployment === "preview"
        ? "previews need email-link sign-in (Google doesn't work on preview URLs)"
        : "turn on Google or email-link sign-in: passkeys alone can't create a user",
    );
  }
  if (config.signUpMode === "allowlist" && env.AUTH_ALLOWED_EMAILS.length === 0) {
    problems.push("AUTH_ALLOWED_EMAILS is empty, so nobody can sign up (sign-up mode is \"allowlist\")");
  }
  if (config.signUpMode === "invite" && env.AUTH_ADMIN_EMAILS.length === 0) {
    problems.push("AUTH_ADMIN_EMAILS is empty, so nobody can create invitations (sign-up mode is \"invite\")");
  }

  if (problems.length > 0) {
    throw new Error(`Auth is misconfigured:\n${problems.map((p) => `  - ${p}`).join("\n")}`);
  }

  return {
    deployment,
    baseURL,
    passkeyRpID: config.methods.passkey ? host : null,
    google,
    emailLink,
    allowedEmails: env.AUTH_ALLOWED_EMAILS,
    adminEmails: env.AUTH_ADMIN_EMAILS,
  };
}
