"use client";

import { passkeyClient } from "@better-auth/passkey/client";
import { magicLinkClient } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";

// The browser side of Better Auth. Talks to /api/auth on the same origin,
// so it needs no URL (and works on every preview URL).
export const authClient = createAuthClient({
  plugins: [passkeyClient(), magicLinkClient()],
});
