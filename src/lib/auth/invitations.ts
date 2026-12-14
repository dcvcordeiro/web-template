import "server-only";
import { and, eq, gt, isNull } from "drizzle-orm";
import { getDb } from "@/db";
import { invitation } from "@/db/auth-schema";
import { invitationExpiry, normalizeEmail } from "./sign-up";

// Invitation reads and writes. Only admins create invitations (see settings page);
// the sign-up hook reads them.

export async function hasOpenInvitation(email: string, now = new Date()): Promise<boolean> {
  const rows = await getDb()
    .select({ id: invitation.id })
    .from(invitation)
    .where(
      and(eq(invitation.email, normalizeEmail(email)), isNull(invitation.acceptedAt), gt(invitation.expiresAt, now)),
    )
    .limit(1);
  return rows.length > 0;
}

export async function markInvitationAccepted(email: string, now = new Date()): Promise<void> {
  await getDb()
    .update(invitation)
    .set({ acceptedAt: now })
    .where(and(eq(invitation.email, normalizeEmail(email)), isNull(invitation.acceptedAt)));
}

/** Creates an invitation, or renews the one for this email. */
export async function upsertInvitation(email: string, invitedByUserId: string, now = new Date()): Promise<void> {
  const values = {
    email: normalizeEmail(email),
    invitedByUserId,
    createdAt: now,
    expiresAt: invitationExpiry(now),
    acceptedAt: null,
  };
  await getDb()
    .insert(invitation)
    .values(values)
    .onConflictDoUpdate({ target: invitation.email, set: values });
}

export async function listInvitations() {
  return getDb().select().from(invitation).orderBy(invitation.createdAt);
}

export async function deleteInvitation(id: string): Promise<void> {
  await getDb().delete(invitation).where(eq(invitation.id, id));
}
