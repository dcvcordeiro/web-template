import "server-only";
import { passkey } from "@better-auth/passkey";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { magicLink } from "better-auth/plugins/magic-link";
import { getDb } from "@/db";
import * as authSchema from "@/db/auth-schema";
import { authEnv } from "@/lib/env";
import { authConfig } from "./config";
import { sendSignInLink } from "./email";
import { hasOpenInvitation, markInvitationAccepted } from "./invitations";
import { resolveAuthSettings, type AuthSettings } from "./settings";
import { canSignUp } from "./sign-up";

// The Better Auth instance. See docs/adr/0002-auth-design.md for the why.
// Created on first use, like getDb(), so `next build` needs no env or database.

export const SIGN_UP_NOT_ALLOWED = "SIGN_UP_NOT_ALLOWED";

const DAY = 60 * 60 * 24;

async function mayCreateUser(settings: AuthSettings, email: string): Promise<boolean> {
  return canSignUp({
    email,
    mode: authConfig.signUpMode,
    allowedEmails: settings.allowedEmails,
    adminEmails: settings.adminEmails,
    // Only hit the database when the answer depends on it.
    hasOpenInvitation: authConfig.signUpMode === "invite" ? await hasOpenInvitation(email) : false,
  });
}

function createAuth() {
  const env = authEnv();
  const settings = resolveAuthSettings(authConfig, env);

  // Plugins are always registered, so their types (and the client's) stay the same;
  // a method switched off has its endpoints disabled instead.
  const disabledPaths = [
    ...(settings.emailLink ? [] : ["/sign-in/magic-link", "/magic-link/verify"]),
    ...(settings.passkeyRpID
      ? []
      : [
          "/passkey/generate-register-options",
          "/passkey/verify-registration",
          "/passkey/generate-authenticate-options",
          "/passkey/verify-authentication",
        ]),
  ];

  return betterAuth({
    appName: authConfig.appName,
    secret: env.BETTER_AUTH_SECRET,
    baseURL: settings.baseURL,
    database: drizzleAdapter(getDb(), { provider: "pg", schema: authSchema }),
    disabledPaths,

    socialProviders: settings.google
      ? { google: { clientId: settings.google.clientId, clientSecret: settings.google.clientSecret } }
      : {},

    session: {
      expiresIn: 30 * DAY,
      updateAge: DAY, // renew at most once a day, when used
      // Most requests read the session from a signed cookie instead of the database.
      // Trade-off: a revoked session keeps working for up to 5 minutes.
      cookieCache: { enabled: true, maxAge: 5 * 60 },
    },

    rateLimit: {
      enabled: true, // the default is production-only; previews need it too
      storage: "database",
    },

    databaseHooks: {
      user: {
        create: {
          // The one sign-up gate: every sign-in method that creates a user passes here.
          before: async (user) => {
            if (!(await mayCreateUser(settings, user.email))) {
              throw new APIError("FORBIDDEN", {
                code: SIGN_UP_NOT_ALLOWED,
                message: "This email can't sign up for this app.",
              });
            }
          },
          after: async (user) => {
            if (authConfig.signUpMode === "invite") await markInvitationAccepted(user.email);
          },
        },
      },
    },

    plugins: [
      passkey({
        rpID: settings.passkeyRpID ?? "localhost",
        rpName: authConfig.appName,
      }),
      magicLink({
        expiresIn: 10 * 60,
        rateLimit: { window: 60, max: 3 },
        sendMagicLink: async ({ email, url }, ctx) => {
          if (!settings.emailLink) return;
          // Don't email addresses that can't sign in: no account and not allowed to sign up.
          // The caller sees the same response either way, so this doesn't reveal who's allowed.
          const existing = await ctx?.context.internalAdapter.findUserByEmail(email);
          if (!existing && !(await mayCreateUser(settings, email))) return;
          await sendSignInLink(settings.emailLink, { to: email, url, appName: authConfig.appName });
        },
      }),
      // Lets server actions set auth cookies. Must stay the last plugin.
      nextCookies(),
    ],
  });
}

export type Auth = ReturnType<typeof createAuth>;

let instance: Auth | undefined;

export function getAuth(): Auth {
  instance ??= createAuth();
  return instance;
}

/** Which sign-in methods the login page should show. */
export function enabledSignInMethods() {
  const settings = resolveAuthSettings(authConfig, authEnv());
  return {
    passkey: settings.passkeyRpID !== null,
    google: settings.google !== null,
    emailLink: settings.emailLink !== null,
  };
}
