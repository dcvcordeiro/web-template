import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { authConfig } from "@/lib/auth/config";
import { listInvitations } from "@/lib/auth/invitations";
import { requireAdmin } from "@/lib/auth/session";
import { INVITATION_LIFETIME_DAYS, isInvitationOpen } from "@/lib/auth/sign-up";
import { InviteForm, RevokeButton } from "./controls";

export const metadata: Metadata = { title: "Invitations" };

export default async function InvitationsPage() {
  await requireAdmin();
  if (authConfig.signUpMode !== "invite") notFound();

  const invitations = await listInvitations();
  const now = new Date();

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-8 px-5 py-10">
      <div className="flex flex-col gap-1">
        <Link href="/settings/security" className="text-sm text-zinc-500">
          ← Security
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight">Invitations</h1>
        <p className="text-zinc-600 dark:text-zinc-400">
          An invited address can sign up with Google or an email link for {INVITATION_LIFETIME_DAYS} days. Tell them
          the app&apos;s address yourself: no email is sent.
        </p>
      </div>

      <InviteForm />

      {invitations.length > 0 && (
        <ul className="flex flex-col divide-y divide-zinc-200 rounded-lg border border-zinc-200 dark:divide-zinc-800 dark:border-zinc-800">
          {invitations.map((invitation) => (
            <li key={invitation.id} className="flex items-center gap-2 p-3">
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{invitation.email}</p>
                <p className="text-sm text-zinc-500">
                  {invitation.acceptedAt
                    ? "Signed up"
                    : isInvitationOpen(invitation, now)
                      ? `Open until ${invitation.expiresAt.toLocaleDateString("en")}`
                      : "Expired"}
                </p>
              </div>
              {!invitation.acceptedAt && <RevokeButton id={invitation.id} />}
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
