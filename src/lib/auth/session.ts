import "server-only";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { authEnv } from "@/lib/env";
import { authConfig } from "./config";
import { getAuth } from "./server";
import { resolveAuthSettings } from "./settings";
import { normalizeEmail } from "./sign-up";

export type Session = NonNullable<Awaited<ReturnType<typeof getSession>>>;

/**
 * The signed-in user's session, or null. Checks the session for real (signed cookie
 * cache, then the database). `cache` makes repeated calls in one request free.
 */
export const getSession = cache(async () => {
  // Read the request headers first: that marks the page as rendered per request,
  // so `next build` never tries to prerender it (and never needs env or a database).
  const requestHeaders = await headers();
  return getAuth().api.getSession({ headers: requestHeaders });
});

/** For pages and layouts: the session, or a redirect to /login. */
export async function requireSession(): Promise<Session> {
  const session = await getSession();
  if (!session) redirect("/login");
  return session;
}

export function isAdmin(session: Session): boolean {
  return resolveAuthSettings(authConfig, authEnv()).adminEmails.includes(normalizeEmail(session.user.email));
}

/** For admin-only pages: non-admins get a 404, so the page doesn't reveal it exists. */
export async function requireAdmin(): Promise<Session> {
  const session = await requireSession();
  if (!isAdmin(session)) notFound();
  return session;
}
