// Every table in the app, gathered in one place for the Drizzle client
// (it enables the `db.query.<table>` relational API).
// Each module owns its tables in src/modules/<module>/schema.ts; re-export them here:
//
//   export * from "@/modules/notes/schema";
//
// drizzle.config.ts reads the schema files directly, so migrations don't depend on this file.
export * from "./auth-schema";
