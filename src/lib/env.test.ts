import { describe, expect, it } from "vitest";
import { parseAuthEnv, parseServerEnv } from "./env";

describe("parseServerEnv", () => {
  it("accepts a Postgres connection string", () => {
    const url = "postgresql://user:pass@ep-x-pooler.eu-central-1.aws.neon.tech/app?sslmode=require";
    expect(parseServerEnv({ DATABASE_URL: url })).toEqual({ DATABASE_URL: url });
  });

  it("accepts the postgres:// scheme too", () => {
    expect(() => parseServerEnv({ DATABASE_URL: "postgres://u:p@localhost/db" })).not.toThrow();
  });

  it("rejects a missing DATABASE_URL and names it", () => {
    expect(() => parseServerEnv({})).toThrow(/DATABASE_URL/);
  });

  it("rejects a non-Postgres URL", () => {
    expect(() => parseServerEnv({ DATABASE_URL: "https://example.com" })).toThrow(/DATABASE_URL/);
  });

  it("does not leak the value in the error message", () => {
    let message = "";
    try {
      parseServerEnv({ DATABASE_URL: "not a url s3cret" });
    } catch (error) {
      message = (error as Error).message;
    }
    expect(message).toMatch(/DATABASE_URL/);
    expect(message).not.toMatch(/s3cret/);
  });
});

describe("parseAuthEnv", () => {
  const secret = "x".repeat(32);

  it("needs only the secret", () => {
    const env = parseAuthEnv({ BETTER_AUTH_SECRET: secret });
    expect(env.AUTH_ALLOWED_EMAILS).toEqual([]);
    expect(env.GOOGLE_CLIENT_ID).toBeUndefined();
  });

  it("rejects a short secret without printing it", () => {
    expect(() => parseAuthEnv({ BETTER_AUTH_SECRET: "tooshort" })).toThrow(/BETTER_AUTH_SECRET/);
    expect(() => parseAuthEnv({ BETTER_AUTH_SECRET: "tooshort" })).not.toThrow(/tooshort/);
  });

  it("splits email lists on commas and spaces, lowercased", () => {
    const env = parseAuthEnv({
      BETTER_AUTH_SECRET: secret,
      AUTH_ALLOWED_EMAILS: " Me@Example.com,you@example.com  them@example.com ",
    });
    expect(env.AUTH_ALLOWED_EMAILS).toEqual(["me@example.com", "you@example.com", "them@example.com"]);
  });

  it("rejects an invalid email in a list", () => {
    expect(() =>
      parseAuthEnv({ BETTER_AUTH_SECRET: secret, AUTH_ADMIN_EMAILS: "not-an-email" }),
    ).toThrow(/AUTH_ADMIN_EMAILS/);
  });

  it("treats blank optional values as unset", () => {
    const env = parseAuthEnv({ BETTER_AUTH_SECRET: secret, GOOGLE_CLIENT_ID: "", BETTER_AUTH_URL: "" });
    expect(env.GOOGLE_CLIENT_ID).toBeUndefined();
    expect(env.BETTER_AUTH_URL).toBeUndefined();
  });
});
