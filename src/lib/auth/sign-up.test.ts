import { describe, expect, it } from "vitest";
import { canSignUp, INVITATION_LIFETIME_DAYS, invitationExpiry, isInvitationOpen, normalizeEmail } from "./sign-up";

const policy = {
  allowedEmails: ["me@example.com"],
  adminEmails: ["admin@example.com"],
};

describe("canSignUp", () => {
  describe("allowlist mode", () => {
    const mode = "allowlist" as const;

    it("lets in an allowlisted email, whatever its case or spacing", () => {
      expect(canSignUp({ email: "me@example.com", mode, ...policy, hasOpenInvitation: false })).toBe(true);
      expect(canSignUp({ email: "  Me@Example.COM ", mode, ...policy, hasOpenInvitation: false })).toBe(true);
    });

    it("keeps out anyone else, even with an invitation", () => {
      expect(canSignUp({ email: "you@example.com", mode, ...policy, hasOpenInvitation: true })).toBe(false);
    });
  });

  describe("invite mode", () => {
    const mode = "invite" as const;

    it("lets in an email with an open invitation", () => {
      expect(canSignUp({ email: "you@example.com", mode, ...policy, hasOpenInvitation: true })).toBe(true);
    });

    it("keeps out an email without one, even if allowlisted", () => {
      expect(canSignUp({ email: "me@example.com", mode, ...policy, hasOpenInvitation: false })).toBe(false);
    });
  });

  describe("open mode", () => {
    it("lets anyone in", () => {
      expect(canSignUp({ email: "anyone@example.com", mode: "open", ...policy, hasOpenInvitation: false })).toBe(
        true,
      );
    });
  });

  it("always lets admins in, so the first admin can sign up in invite mode", () => {
    for (const mode of ["allowlist", "invite", "open"] as const) {
      expect(canSignUp({ email: "Admin@example.com", mode, ...policy, hasOpenInvitation: false })).toBe(true);
    }
  });
});

describe("invitations", () => {
  const now = new Date("2026-01-01T12:00:00Z");

  it("expire after 7 days", () => {
    expect(INVITATION_LIFETIME_DAYS).toBe(7);
    expect(invitationExpiry(now)).toEqual(new Date("2026-01-08T12:00:00Z"));
  });

  it("are open until they expire or are used", () => {
    const invitation = { expiresAt: invitationExpiry(now), acceptedAt: null };
    expect(isInvitationOpen(invitation, now)).toBe(true);
    expect(isInvitationOpen(invitation, new Date("2026-01-08T11:59:59Z"))).toBe(true);
    expect(isInvitationOpen(invitation, new Date("2026-01-08T12:00:00Z"))).toBe(false);
    expect(isInvitationOpen({ ...invitation, acceptedAt: now }, now)).toBe(false);
  });
});

describe("normalizeEmail", () => {
  it("trims and lowercases", () => {
    expect(normalizeEmail("  Me@Example.COM ")).toBe("me@example.com");
  });
});
