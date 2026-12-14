import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { safeNextPath } from "@/lib/auth/routes";
import { enabledSignInMethods } from "@/lib/auth/server";
import { requireSession } from "@/lib/auth/session";
import { AddPasskey } from "./add-passkey";

export const metadata: Metadata = { title: "Add a passkey" };

// Shown once, right after a user is created: passkeys can't create users,
// so this is the moment to add one (see docs/adr/0002-auth-design.md).
export default async function WelcomePage({ searchParams }: PageProps<"/welcome">) {
  await requireSession();
  const params = await searchParams;
  const next = safeNextPath(typeof params.next === "string" ? params.next : null);
  if (!enabledSignInMethods().passkey) redirect(next);

  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-6 px-5 py-10">
      <h1 className="text-2xl font-semibold tracking-tight">Add a passkey to this device</h1>
      <p className="text-zinc-600 dark:text-zinc-400">
        Next time, sign in with Face ID, Touch ID or your screen lock instead of waiting for an email.
      </p>
      <AddPasskey next={next} />
    </main>
  );
}
