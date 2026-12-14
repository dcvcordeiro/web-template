"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { createInvitation, revokeInvitation } from "./actions";

export function InviteForm() {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <form
      ref={formRef}
      className="flex flex-col gap-3"
      action={(form) =>
        startTransition(async () => {
          const result = await createInvitation(form);
          if (!result.ok) return setError(result.fieldErrors.email?.[0] ?? "Check the address.");
          setError(null);
          formRef.current?.reset();
          router.refresh();
        })
      }
    >
      <label htmlFor="invite-email" className="text-sm font-medium">
        Email to invite
      </label>
      <input
        id="invite-email"
        name="email"
        type="email"
        required
        inputMode="email"
        className="h-12 rounded-lg border border-zinc-300 px-4 text-base dark:border-zinc-700 dark:bg-zinc-900"
      />
      {error && (
        <p role="alert" className="text-sm text-red-700 dark:text-red-300">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="h-12 rounded-lg bg-zinc-900 px-4 font-medium text-white disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900"
      >
        Invite
      </button>
    </form>
  );
}

export function RevokeButton({ id }: { id: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      className="h-11 px-2 text-sm text-red-700 dark:text-red-300"
      onClick={() =>
        startTransition(async () => {
          await revokeInvitation({ id });
          router.refresh();
        })
      }
    >
      Revoke
    </button>
  );
}
