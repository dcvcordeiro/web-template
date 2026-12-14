import { beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";

// The guards read the session through ./session; replace it with a fake per test.
const getSession = vi.fn();
vi.mock("server-only", () => ({}));
vi.mock("./session", () => ({ getSession: () => getSession() }));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`REDIRECT ${url}`);
  },
}));

const { authedAction, authedRoute } = await import("./guards");

const signedIn = { user: { id: "user-1", email: "me@example.com" }, session: { id: "s1" } };

describe("authedAction", () => {
  const action = authedAction(z.object({ text: z.string().min(1) }), async (input, { userId }) => ({
    userId,
    text: input.text,
  }));

  beforeEach(() => getSession.mockReset());

  it("redirects to /login without a session, before running anything", async () => {
    getSession.mockResolvedValue(null);
    await expect(action({ text: "hi" })).rejects.toThrow("REDIRECT /login");
  });

  it("passes the signed-in user's id and the parsed input", async () => {
    getSession.mockResolvedValue(signedIn);
    expect(await action({ text: "hi" })).toEqual({ ok: true, data: { userId: "user-1", text: "hi" } });
  });

  it("returns field errors for invalid input without running the action", async () => {
    getSession.mockResolvedValue(signedIn);
    const result = await action({ text: "" });
    expect(result.ok).toBe(false);
    expect(!result.ok && result.fieldErrors.text).toBeTruthy();
  });

  it("accepts FormData", async () => {
    getSession.mockResolvedValue(signedIn);
    const form = new FormData();
    form.set("text", "from a form");
    expect(await action(form)).toEqual({ ok: true, data: { userId: "user-1", text: "from a form" } });
  });
});

describe("authedRoute", () => {
  const route = authedRoute(async (_request, { userId }) => Response.json({ userId }));

  it("returns 401 without a session", async () => {
    getSession.mockResolvedValue(null);
    expect((await route(new Request("http://x/api/test"), {})).status).toBe(401);
  });

  it("passes the signed-in user's id", async () => {
    getSession.mockResolvedValue(signedIn);
    expect(await (await route(new Request("http://x/api/test"), {})).json()).toEqual({ userId: "user-1" });
  });
});
