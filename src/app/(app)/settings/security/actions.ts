"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { authedAction } from "@/lib/auth/guards";
import { getAuth } from "@/lib/auth/server";

// Better Auth checks that the passkey belongs to the signed-in user (from the
// session in the request headers); authedAction adds the session check and Zod
// validation every action gets.

export const renamePasskey = authedAction(
  z.object({ id: z.string().min(1), name: z.string().trim().min(1).max(50) }),
  async ({ id, name }) => {
    await getAuth().api.updatePasskey({ body: { id, name }, headers: await headers() });
  },
);

export const deletePasskey = authedAction(z.object({ id: z.string().min(1) }), async ({ id }) => {
  await getAuth().api.deletePasskey({ body: { id }, headers: await headers() });
});

export const signOutEverywhere = authedAction(z.object({}), async () => {
  await getAuth().api.revokeSessions({ headers: await headers() });
  redirect("/login");
});
