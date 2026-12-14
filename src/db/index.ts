import "server-only";
import { neon } from "@neondatabase/serverless";
import { drizzle, type NeonHttpDatabase } from "drizzle-orm/neon-http";
import { serverEnv } from "@/lib/env";
import * as schema from "./schema";

// The neon-http driver sends each query as an HTTP request: there is no connection
// pool to keep alive, which suits short-lived serverless functions on Vercel.
// Trade-off: no interactive `db.transaction()`. Use `db.batch([...])` to run several
// statements atomically. If you ever need interactive transactions, switch this file
// to `drizzle-orm/neon-serverless` (WebSocket pool); the rest of the app stays the same.
//
// `import "server-only"` makes the build fail if a Client Component imports this file,
// so the connection string can't end up in browser code.

export type Database = NeonHttpDatabase<typeof schema>;

let instance: Database | undefined;

// Created on first use, not at import, so `next build` passes without DATABASE_URL.
export function getDb(): Database {
  instance ??= drizzle({ client: neon(serverEnv().DATABASE_URL), schema });
  return instance;
}
