import { z } from "zod";

// Every environment variable the app reads at runtime, validated with Zod.
// Keep in sync with .env.example (which lists them without values).
const serverEnvSchema = z.object({
  // Neon's pooled connection string (host contains "-pooler"). Used by the app.
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

export function parseServerEnv(source: Record<string, string | undefined>): ServerEnv {
  const result = serverEnvSchema.safeParse(source);
  if (!result.success) {
    // Name the bad variables but never print their values: they hold secrets.
    throw new Error(`Invalid environment variables:\n${z.prettifyError(result.error)}`);
  }
  return result.data;
}

let cached: ServerEnv | undefined;

// Read lazily, on first use, not at import time: `next build` imports server
// modules without any env set, and must still pass.
export function serverEnv(): ServerEnv {
  cached ??= parseServerEnv(process.env);
  return cached;
}
