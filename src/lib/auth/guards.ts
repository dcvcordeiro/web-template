import "server-only";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getSession, type Session } from "./session";

// Wrappers that make the safe path the easy one: code inside them can't run without
// a valid session, and server actions can't run on unvalidated input.

export type ActionResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: "INVALID_INPUT"; fieldErrors: Partial<Record<string, string[]>> };

type Context = { userId: string; session: Session };

/**
 * Wrap every server action:
 *
 *   export const addNote = authedAction(z.object({ text: z.string().min(1) }), async (input, { userId }) => {
 *     await createNote(userId, input.text);
 *   });
 *
 * Accepts a plain object or FormData. No session: redirects to /login.
 * Invalid input: returns field errors instead of throwing, so forms can show them.
 */
export function authedAction<Schema extends z.ZodType, T>(
  schema: Schema,
  fn: (input: z.infer<Schema>, ctx: Context) => Promise<T>,
) {
  return async (input: z.input<Schema> | FormData): Promise<ActionResult<T>> => {
    const session = await getSession();
    if (!session) redirect("/login");

    const raw = input instanceof FormData ? Object.fromEntries(input) : input;
    const parsed = schema.safeParse(raw);
    if (!parsed.success) {
      return { ok: false, error: "INVALID_INPUT", fieldErrors: z.flattenError(parsed.error).fieldErrors };
    }
    return { ok: true, data: await fn(parsed.data, { userId: session.user.id, session }) };
  };
}

/**
 * Wrap every route handler. No session: 401. Validate the body or query inside
 * with Zod, as with any input.
 */
export function authedRoute<RouteContext>(
  fn: (request: Request, ctx: Context, routeContext: RouteContext) => Promise<Response>,
) {
  return async (request: Request, routeContext: RouteContext): Promise<Response> => {
    const session = await getSession();
    if (!session) return Response.json({ error: "UNAUTHORIZED" }, { status: 401 });
    return fn(request, { userId: session.user.id, session }, routeContext);
  };
}
