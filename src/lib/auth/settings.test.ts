import { describe, expect, it } from "vitest";
import { parseAuthEnv } from "@/lib/env";
import type { AuthConfig } from "./config";
import { resolveAuthSettings } from "./settings";

const config: AuthConfig = {
  appName: "Test",
  signUpMode: "allowlist",
  methods: { passkey: true, google: true, emailLink: true },
};

const env = (vars: Record<string, string> = {}) =>
  parseAuthEnv({ BETTER_AUTH_SECRET: "x".repeat(32), AUTH_ALLOWED_EMAILS: "me@example.com", ...vars });

const google = { GOOGLE_CLIENT_ID: "id", GOOGLE_CLIENT_SECRET: "secret" };
const resend = { RESEND_API_KEY: "re_key", EMAIL_FROM: "App <login@example.com>" };

const without = (vars: Record<string, string>, ...keys: string[]) =>
  Object.fromEntries(Object.entries(vars).filter(([key]) => !keys.includes(key)));

describe("resolveAuthSettings", () => {
  describe("locally", () => {
    it("runs on localhost with no keys: Google hidden, links printed to the terminal", () => {
      const s = resolveAuthSettings(config, env());
      expect(s.deployment).toBe("local");
      expect(s.baseURL).toBe("http://localhost:3000");
      expect(s.passkeyRpID).toBe("localhost");
      expect(s.google).toBeNull();
      expect(s.emailLink).toEqual({ kind: "console" });
    });

    it("uses Google and Resend when their keys are set", () => {
      const s = resolveAuthSettings(config, env({ ...google, ...resend }));
      expect(s.google).toEqual({ clientId: "id", clientSecret: "secret" });
      expect(s.emailLink).toEqual({ kind: "resend", apiKey: "re_key", from: "App <login@example.com>" });
    });
  });

  describe("in production", () => {
    const prod = { VERCEL_ENV: "production", VERCEL_PROJECT_PRODUCTION_URL: "app.vercel.app", ...google, ...resend };

    it("uses the production URL", () => {
      const s = resolveAuthSettings(config, env(prod));
      expect(s.baseURL).toBe("https://app.vercel.app");
      expect(s.passkeyRpID).toBe("app.vercel.app");
    });

    it("prefers BETTER_AUTH_URL, for a custom domain", () => {
      const s = resolveAuthSettings(config, env({ ...prod, BETTER_AUTH_URL: "https://myapp.com" }));
      expect(s.baseURL).toBe("https://myapp.com");
      expect(s.passkeyRpID).toBe("myapp.com");
    });

    it("fails when a switched-on method has no keys, naming them", () => {
      expect(() => resolveAuthSettings(config, env(without(prod, "GOOGLE_CLIENT_ID")))).toThrow(/GOOGLE_CLIENT_ID/);
      expect(() => resolveAuthSettings(config, env(without(prod, "RESEND_API_KEY")))).toThrow(/RESEND_API_KEY/);
    });

    it("doesn't need keys for a switched-off method", () => {
      const off = { ...config, methods: { passkey: true, google: false, emailLink: true } };
      const noGoogle = without(prod, "GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET");
      expect(resolveAuthSettings(off, env(noGoogle)).google).toBeNull();
    });
  });

  describe("on a preview", () => {
    const preview = {
      VERCEL_ENV: "preview",
      VERCEL_URL: "app-abc123-team.vercel.app",
      VERCEL_BRANCH_URL: "app-git-feat-team.vercel.app",
      ...resend,
    };

    it("answers on both preview URLs, with passkeys bound to the branch URL", () => {
      const s = resolveAuthSettings(config, env(preview));
      expect(s.baseURL).toEqual({
        allowedHosts: ["app-git-feat-team.vercel.app", "app-abc123-team.vercel.app"],
        fallback: "https://app-git-feat-team.vercel.app",
        protocol: "https",
      });
      expect(s.passkeyRpID).toBe("app-git-feat-team.vercel.app");
    });

    it("turns Google off even when its keys are set", () => {
      expect(resolveAuthSettings(config, env({ ...preview, ...google })).google).toBeNull();
    });

    it("fails if email links are off, since nothing could sign in", () => {
      const noEmail = { ...config, methods: { passkey: true, google: true, emailLink: false } };
      expect(() => resolveAuthSettings(noEmail, env(preview))).toThrow(/previews need email-link/);
    });
  });

  describe("sign-up mode", () => {
    it("fails in allowlist mode with an empty allowlist", () => {
      expect(() => resolveAuthSettings(config, env({ AUTH_ALLOWED_EMAILS: "" }))).toThrow(/AUTH_ALLOWED_EMAILS/);
    });

    it("fails in invite mode with no admins", () => {
      const invite = { ...config, signUpMode: "invite" as const };
      expect(() => resolveAuthSettings(invite, env())).toThrow(/AUTH_ADMIN_EMAILS/);
      expect(resolveAuthSettings(invite, env({ AUTH_ADMIN_EMAILS: "me@example.com" })).adminEmails).toEqual([
        "me@example.com",
      ]);
    });

    it("needs no list in open mode", () => {
      const open = { ...config, signUpMode: "open" as const };
      expect(() => resolveAuthSettings(open, env({ AUTH_ALLOWED_EMAILS: "" }))).not.toThrow();
    });
  });

  it("fails when only passkeys are on", () => {
    const passkeyOnly = { ...config, methods: { passkey: true, google: false, emailLink: false } };
    expect(() => resolveAuthSettings(passkeyOnly, env())).toThrow(/passkeys alone/);
  });

  it("lists every problem at once", () => {
    const invite = { ...config, signUpMode: "invite" as const };
    expect(() => resolveAuthSettings(invite, env({ VERCEL_ENV: "production" }))).toThrow(
      /BETTER_AUTH_URL[\s\S]*GOOGLE_CLIENT_ID[\s\S]*RESEND_API_KEY[\s\S]*AUTH_ADMIN_EMAILS/,
    );
  });
});
