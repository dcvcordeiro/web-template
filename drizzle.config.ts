import { loadEnvConfig } from "@next/env";
import { defineConfig } from "drizzle-kit";

// drizzle-kit doesn't read .env.local on its own. Load env files the same way
// Next does, so `vercel env pull .env.local` works for both.
loadEnvConfig(process.cwd());

// Used by `pnpm db:generate` (reads the schema, writes SQL migrations to ./drizzle)
// and `pnpm db:migrate` (applies them to the database).
export default defineConfig({
  dialect: "postgresql",
  // Auth tables are shared by every module; each module owns its own tables.
  schema: ["./src/db/auth-schema.ts", "./src/modules/*/schema.ts"],
  out: "./drizzle",
  dbCredentials: {
    // Migrations use Neon's direct (unpooled) connection: the pooler runs in
    // transaction mode, which doesn't suit schema changes.
    // `db:generate` needs no database, so an empty value is fine there.
    url: process.env.DATABASE_URL_UNPOOLED ?? "",
  },
});
