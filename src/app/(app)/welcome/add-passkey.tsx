"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/lib/auth/client";

export function AddPasskey({ next }: { next: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function add() {
    setBusy(true);
    setFailed(false);
    const result = await authClient.passkey.addPasskey();
    setBusy(false);
    if (result?.error) setFailed(true);
    else router.replace(next);
  }

  return (
    <div className="flex flex-col gap-3">
      {failed && (
        <p role="alert" className="text-sm text-red-700 dark:text-red-300">
          The passkey wasn&apos;t added. Try again, or skip and add one later in Security settings.
        </p>
      )}
      <button
        type="button"
        onClick={add}
        disabled={busy}
        className="h-12 rounded-lg bg-zinc-900 px-4 font-medium text-white disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900"
      >
        Add a passkey
      </button>
      <button type="button" onClick={() => router.replace(next)} className="h-12 rounded-lg px-4 text-zinc-600 dark:text-zinc-400">
        Not now
      </button>
    </div>
  );
}
