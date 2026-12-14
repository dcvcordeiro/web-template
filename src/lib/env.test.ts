import { describe, expect, it } from "vitest";
import { parseServerEnv } from "./env";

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
