import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { authConfig } from "@/lib/auth/config";
import { enabledSignInMethods, getAuth } from "@/lib/auth/server";
import { isAdmin, requireSession } from "@/lib/auth/session";
import { AddPasskeyButton, PasskeyRow, SignOutEverywhere } from "./controls";

export const metadata: Metadata = { title: "Security" };

export default async function SecurityPage() {
  const session = await requireSession();
  const methods = enabledSignInMethods();
  const passkeys = methods.passkey ? await getAuth().api.listPasskeys({ headers: await headers() }) : [];

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-8 px-5 py-10">
      <div className="flex flex-col gap-1">
        <Link href="/" className="text-sm text-zinc-500">
          ← Home
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight">Security</h1>
        <p className="text-zinc-600 dark:text-zinc-400">Signed in as {session.user.email}</p>
      </div>

      {methods.passkey && (
        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-medium">Passkeys</h2>
          {passkeys.length === 0 ? (
            <p className="text-zinc-600 dark:text-zinc-400">No passkeys yet.</p>
          ) : (
            <ul className="flex flex-col divide-y divide-zinc-200 rounded-lg border border-zinc-200 dark:divide-zinc-800 dark:border-zinc-800">
              {passkeys.map((passkey) => (
                <PasskeyRow
                  key={passkey.id}
                  id={passkey.id}
                  name={passkey.name ?? "Passkey"}
                  createdAt={passkey.createdAt ? new Date(passkey.createdAt).toLocaleDateString("en") : null}
                />
              ))}
            </ul>
          )}
          <AddPasskeyButton />
        </section>
      )}

      {authConfig.signUpMode === "invite" && isAdmin(session) && (
        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-medium">Invitations</h2>
          <Link href="/settings/invitations" className="rounded-lg border border-zinc-200 px-4 py-3 dark:border-zinc-800">
            Invite someone
          </Link>
        </section>
      )}

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-medium">Devices</h2>
        <p className="text-zinc-600 dark:text-zinc-400">Lost a phone? Sign out everywhere, including here.</p>
        <SignOutEverywhere />
      </section>
    </main>
  );
}
