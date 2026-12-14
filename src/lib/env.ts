import { z } from "zod";

// Every environment variable the app reads at runtime, validated with Zod.
// Keep in sync with .env.example (which lists them without values).
//
// Two groups, each read lazily on first use, not at import time: `next build`
// imports server modules without any env set, and must still pass.
// - serverEnv(): the database. Also needed by scripts that don't touch auth.
// - authEnv(): sign-in. Which of these are required depends on the sign-in methods
//   switched on in src/lib/auth/config.ts; src/lib/auth/settings.ts checks that.

function parse<T extends z.ZodType>(schema: T, source: Record<string, string | undefined>): z.infer<T> {
  const result = schema.safeParse(source);
  if (!result.success) {
    // Name the bad variables but never print their values: they hold secrets.
    throw new Error(`Invalid environment variables:\n${z.prettifyError(result.error)}`);
  }
  return result.data;
}

const serverEnvSchema = z.object({
  // Neon's pooled connection string (host contains "-pooler"). Used by the app.
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

export function parseServerEnv(source: Record<string, string | undefined>): ServerEnv {
  return parse(serverEnvSchema, source);
}

let cachedServer: ServerEnv | undefined;

export function serverEnv(): ServerEnv {
  cachedServer ??= parseServerEnv(process.env);
  return cachedServer;
}

// Optional values arrive as "" when a variable is declared but left blank
// (e.g. copied from .env.example): treat that the same as unset.
const optional = <T extends z.ZodType>(schema: T) =>
  z.preprocess((value) => (value === "" ? undefined : value), schema.optional());

// "a@x.com, B@y.com" -> ["a@x.com", "b@y.com"]. Emails compare lowercase everywhere.
const emailList = z
  .string()
  .default("")
  .transform((value) =>
    value
      .split(/[\s,]+/)
      .map((email) => email.trim().toLowerCase())
      .filter(Boolean),
  )
  .pipe(z.array(z.email()));

const authEnvSchema = z.object({
  // Signs session cookies and tokens. Generate with: openssl rand -base64 32
  BETTER_AUTH_SECRET: z.string().min(32, "must be at least 32 characters"),
  // The app's public URL. Optional: on Vercel it's derived from VERCEL_* below,
  // locally it defaults to http://localhost:3000. Set it for a custom domain.
  BETTER_AUTH_URL: optional(z.url({ protocol: /^https?$/ })),

  AUTH_ALLOWED_EMAILS: emailList,
  AUTH_ADMIN_EMAILS: emailList,

  GOOGLE_CLIENT_ID: optional(z.string()),
  GOOGLE_CLIENT_SECRET: optional(z.string()),

  RESEND_API_KEY: optional(z.string()),
  // e.g. "My App <login@myapp.com>". Without a verified domain, use "onboarding@resend.dev".
  EMAIL_FROM: optional(z.string()),

  // Set by Vercel on every deployment; absent locally and in CI.
  VERCEL_ENV: optional(z.enum(["production", "preview", "development"])),
  VERCEL_URL: optional(z.string()),
  VERCEL_BRANCH_URL: optional(z.string()),
  VERCEL_PROJECT_PRODUCTION_URL: optional(z.string()),
});

export type AuthEnv = z.infer<typeof authEnvSchema>;

export function parseAuthEnv(source: Record<string, string | undefined>): AuthEnv {
  return parse(authEnvSchema, source);
}

let cachedAuth: AuthEnv | undefined;

export function authEnv(): AuthEnv {
  cachedAuth ??= parseAuthEnv(process.env);
  return cachedAuth;
}
