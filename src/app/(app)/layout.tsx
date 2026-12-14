import { Suspense } from "react";
import { requireSession } from "@/lib/auth/session";

// Every page under (app) needs a signed-in user. This is the real check;
// src/proxy.ts only filters out requests without a cookie.
//
// Why the <Suspense>: cacheComponents is on, so Next prerenders a static shell for
// every route at build time. Reading the session (a per-request value) has to happen
// inside a Suspense boundary; the fallback is the shell, and the page streams in after
// the check. Children render only inside SessionGate, after the check passes.
//
// Pages that read user data still call requireSession() themselves, for their userId
// and so they never rely on a layout (layouts don't re-run on every navigation).
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex flex-1 flex-col">
      <Suspense fallback={<p className="sr-only">Loading…</p>}>
        <SessionGate>{children}</SessionGate>
      </Suspense>
    </div>
  );
}

async function SessionGate({ children }: { children: React.ReactNode }) {
  await requireSession();
  return children;
}
