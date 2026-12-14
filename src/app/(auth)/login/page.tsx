import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { safeNextPath } from "@/lib/auth/routes";
import { enabledSignInMethods } from "@/lib/auth/server";
import { getSession } from "@/lib/auth/session";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in" };

// Public by design (see src/lib/auth/routes.ts). Shows no data, only the sign-in methods.
export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-8 px-5 py-10">
      <h1 className="text-2xl font-semibold tracking-tight">Sign in</h1>
      {/* The methods depend on env and the request, so they render per request (see the (app) layout). */}
      <Suspense fallback={<div className="h-56" />}>
        <LoginMethods searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function LoginMethods({ searchParams }: Pick<PageProps<"/login">, "searchParams">) {
  const params = await searchParams;
  const next = safeNextPath(typeof params.next === "string" ? params.next : null);

  if (await getSession()) redirect(next);

  return (
    <LoginForm
      methods={enabledSignInMethods()}
      next={next}
      error={typeof params.error === "string" ? params.error : null}
    />
  );
}
