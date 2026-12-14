import { describe, expect, it } from "vitest";
import { isPublicPath, safeNextPath } from "./routes";

describe("isPublicPath", () => {
  it.each(["/login", "/login/check-email", "/api/auth/get-session", "/~offline", "/manifest.webmanifest", "/serwist/sw.js"])(
    "%s is public",
    (path) => expect(isPublicPath(path)).toBe(true),
  );

  it.each(["/", "/settings/security", "/notes", "/api/notes", "/loginx", "/api/authx"])("%s needs a session", (path) =>
    expect(isPublicPath(path)).toBe(false),
  );
});

describe("safeNextPath", () => {
  it("keeps an app path", () => {
    expect(safeNextPath("/settings/security?tab=1")).toBe("/settings/security?tab=1");
  });

  it.each([null, "", "https://evil.com", "//evil.com", "/\\evil.com", "/login", "notapath"])(
    "falls back to / for %s",
    (value) => expect(safeNextPath(value)).toBe("/"),
  );
});
