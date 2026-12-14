"use server";

import { notFound } from "next/navigation";
import { z } from "zod";
import { authConfig } from "@/lib/auth/config";
import { authedAction } from "@/lib/auth/guards";
import { deleteInvitation, upsertInvitation } from "@/lib/auth/invitations";
import { isAdmin, type Session } from "@/lib/auth/session";

// Only admins, and only in "invite" mode. Checked here, not just by hiding the page:
// a server action can be called directly.
function assertCanInvite(session: Session) {
  if (authConfig.signUpMode !== "invite" || !isAdmin(session)) notFound();
}

export const createInvitation = authedAction(z.object({ email: z.email() }), async ({ email }, { userId, session }) => {
  assertCanInvite(session);
  await upsertInvitation(email, userId);
});

export const revokeInvitation = authedAction(z.object({ id: z.string().min(1) }), async ({ id }, { session }) => {
  assertCanInvite(session);
  await deleteInvitation(id);
});
