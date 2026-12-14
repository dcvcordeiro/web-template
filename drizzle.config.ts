import { defineConfig } from "drizzle-kit";

// Used by `pnpm db:generate` (reads the schema, writes SQL migrations to ./drizzle)
// and `pnpm db:migrate` (applies them to DATABASE_URL).
export default defineConfig({
  dialect: "postgresql",
  // Each module owns its tables: src/modules/<module>/schema.ts
  schema: "./src/modules/*/schema.ts",
  out: "./drizzle",
  dbCredentials: {
    url: process.env.DATABASE_URL ?? "",
  },
});
