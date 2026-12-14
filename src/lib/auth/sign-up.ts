import type { SignUpMode } from "./config";

// Who may become a new user. Pure, so the rules are unit-tested; the caller looks up
// invitations. Called from Better Auth's user-create hook (every sign-in method passes
// through it) and before sending an email link. Existing users never reach this:
// they can always sign in.

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function canSignUp(input: {
  email: string;
  mode: SignUpMode;
  allowedEmails: string[];
  adminEmails: string[];
  hasOpenInvitation: boolean;
}): boolean {
  const email = normalizeEmail(input.email);
  // Admins can always sign up: otherwise nobody could create the first invitation.
  if (input.adminEmails.includes(email)) return true;
  switch (input.mode) {
    case "open":
      return true;
    case "allowlist":
      return input.allowedEmails.includes(email);
    case "invite":
      return input.hasOpenInvitation;
  }
}

export const INVITATION_LIFETIME_DAYS = 7;

export function invitationExpiry(createdAt: Date): Date {
  return new Date(createdAt.getTime() + INVITATION_LIFETIME_DAYS * 24 * 60 * 60 * 1000);
}

export function isInvitationOpen(
  invitation: { expiresAt: Date; acceptedAt: Date | null },
  now: Date,
): boolean {
  return invitation.acceptedAt === null && now < invitation.expiresAt;
}
