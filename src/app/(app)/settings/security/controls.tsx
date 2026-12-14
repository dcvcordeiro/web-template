"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { authClient } from "@/lib/auth/client";
import { deletePasskey, renamePasskey, signOutEverywhere } from "./actions";

export function PasskeyRow({ id, name, createdAt }: { id: string; name: string; createdAt: string | null }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [editing, setEditing] = useState(false);

  if (editing) {
    return (
      <li className="p-3">
        <form
          className="flex gap-2"
          action={(form) =>
            startTransition(async () => {
              const result = await renamePasskey({ id, name: String(form.get("name") ?? "") });
              if (result.ok) {
                setEditing(false);
                router.refresh();
              }
            })
          }
        >
          <input
            name="name"
            defaultValue={name}
            maxLength={50}
            required
            aria-label="Passkey name"
            className="h-11 min-w-0 flex-1 rounded-lg border border-zinc-300 px-3 dark:border-zinc-700 dark:bg-zinc-900"
          />
          <button type="submit" disabled={pending} className="h-11 rounded-lg px-3 font-medium">
            Save
          </button>
        </form>
      </li>
    );
  }

  return (
    <li className="flex items-center gap-2 p-3">
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">{name}</p>
        {createdAt && <p className="text-sm text-zinc-500">Added {createdAt}</p>}
      </div>
      <button type="button" onClick={() => setEditing(true)} className="h-11 px-2 text-sm">
        Rename
      </button>
      <button
        type="button"
        disabled={pending}
        className="h-11 px-2 text-sm text-red-700 dark:text-red-300"
        onClick={() => {
          if (!confirm(`Delete "${name}"? You won't be able to sign in with it any more.`)) return;
          startTransition(async () => {
            await deletePasskey({ id });
            router.refresh();
          });
        }}
      >
        Delete
      </button>
    </li>
  );
}

export function AddPasskeyButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        disabled={busy}
        className="h-12 rounded-lg border border-zinc-300 px-4 font-medium disabled:opacity-50 dark:border-zinc-700"
        onClick={async () => {
          setBusy(true);
          setFailed(false);
          const result = await authClient.passkey.addPasskey();
          setBusy(false);
          if (result?.error) setFailed(true);
          else router.refresh();
        }}
      >
        Add a passkey on this device
      </button>
      {failed && (
        <p role="alert" className="text-sm text-red-700 dark:text-red-300">
          The passkey wasn&apos;t added.
        </p>
      )}
    </div>
  );
}

export function SignOutEverywhere() {
  const [pending, startTransition] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      className="h-12 rounded-lg border border-red-300 px-4 font-medium text-red-700 disabled:opacity-50 dark:border-red-900 dark:text-red-300"
      onClick={() => {
        if (!confirm("Sign out on every device?")) return;
        startTransition(async () => {
          await signOutEverywhere({});
        });
      }}
    >
      Sign out everywhere
    </button>
  );
}
