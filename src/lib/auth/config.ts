// Per-app auth settings. Change these in code (they're reviewed in PRs);
// secrets and email addresses live in env vars instead. See docs/adr/0002-auth-design.md.

export type SignUpMode = "allowlist" | "invite" | "open";

export type AuthConfig = {
  /** Shown in passkey prompts and sign-in emails. */
  appName: string;
  /**
   * Who may create a new user (existing users can always sign in):
   * - "allowlist": only emails in AUTH_ALLOWED_EMAILS
   * - "invite": only emails with an open invitation (admins in AUTH_ADMIN_EMAILS create them)
   * - "open": anyone
   */
  signUpMode: SignUpMode;
  /** Sign-in methods. Turning one off hides it and disables its endpoints. */
  methods: {
    passkey: boolean;
    google: boolean;
    emailLink: boolean;
  };
};

export const authConfig: AuthConfig = {
  appName: "Web Template",
  signUpMode: "allowlist",
  methods: {
    passkey: true,
    google: true,
    emailLink: true,
  },
};
