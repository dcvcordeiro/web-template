import { toNextJsHandler } from "better-auth/next-js";
import { getAuth } from "@/lib/auth/server";

// Better Auth's endpoints (/api/auth/*): sign-in, callbacks, passkeys, sign-out.
// Public by necessity; each endpoint checks the session itself where it needs one.
// The handler is resolved per request so the build doesn't need auth env vars.
const handler = toNextJsHandler((request) => getAuth().handler(request));

export const { GET, POST } = handler;
