import { neon } from "@neondatabase/serverless";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { testUtils } from "better-auth/plugins";
import { drizzle } from "drizzle-orm/neon-http";
import * as authSchema from "../../src/db/auth-schema";

// Signed-in e2e tests create a user and a real session straight in the database,
// rather than clicking through Google or reading email. They need a real Neon database
// (a throwaway branch is ideal) with migrations applied:
//
//   E2E_DATABASE=1 DATABASE_URL=<branch pooled url> pnpm test:e2e
//
// This builds a second Better Auth instance on the same database and secret as the app,
// so the session cookies it signs are ones the app accepts. Not used by the app itself.

export const hasTestDatabase = process.env.E2E_DATABASE === "1";

export async function getTestAuth() {
  const auth = betterAuth({
    secret: process.env.BETTER_AUTH_SECRET,
    baseURL: "http://localhost:3000",
    database: drizzleAdapter(drizzle({ client: neon(process.env.DATABASE_URL!) }), {
      provider: "pg",
      schema: authSchema,
    }),
    plugins: [testUtils()],
  });
  return (await auth.$context).test;
}
