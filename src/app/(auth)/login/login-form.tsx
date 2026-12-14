"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { authClient } from "@/lib/auth/client";

type Props = {
  methods: { passkey: boolean; google: boolean; emailLink: boolean };
  /** Where to go after signing in (already checked to be a safe path). */
  next: string;
  /** Error code from a failed Google or email-link sign-in, via ?error= */
  error: string | null;
};

// New users go here first, to add a passkey on this device.
const NEW_USER_URL = "/welcome";

export function LoginForm({ methods, next, error }: Props) {
  const router = useRouter();
  const [message, setMessage] = useState<string | null>(error ? describeError(error) : null);
  const [emailSent, setEmailSent] = useState(false);
  const [busy, setBusy] = useState(false);

  // Passkey autofill: when the browser has a passkey for this site, it offers it in the
  // email field's suggestions. Runs in the background until the user picks one.
  useEffect(() => {
    if (!methods.passkey || typeof PublicKeyCredential === "undefined") return;
    let cancelled = false;
    void PublicKeyCredential.isConditionalMediationAvailable?.().then((available) => {
      if (!available || cancelled) return;
      void authClient.signIn.passkey({ autoFill: true }).then((result) => {
        if (!cancelled && result.data) router.replace(next);
      });
    });
    return () => {
      cancelled = true;
    };
  }, [methods.passkey, next, router]);

  async function signInWithPasskey() {
    setBusy(true);
    setMessage(null);
    const result = await authClient.signIn.passkey();
    setBusy(false);
    if (result.data) router.replace(next);
    // Cancelling the browser prompt is an error too; only mention real failures.
    else if (result.error && result.error.status !== 0) {
      setMessage("That passkey didn't work. Try again, or use another option below.");
    }
  }

  async function signInWithGoogle() {
    setBusy(true);
    await authClient.signIn.social({
      provider: "google",
      callbackURL: next,
      newUserCallbackURL: `${NEW_USER_URL}?next=${encodeURIComponent(next)}`,
      errorCallbackURL: "/login",
    });
    // The browser is now leaving for Google.
  }

  async function sendEmailLink(formData: FormData) {
    const email = String(formData.get("email") ?? "").trim();
    if (!email) return;
    setBusy(true);
    setMessage(null);
    const result = await authClient.signIn.magicLink({
      email,
      callbackURL: next,
      newUserCallbackURL: `${NEW_USER_URL}?next=${encodeURIComponent(next)}`,
      errorCallbackURL: "/login",
    });
    setBusy(false);
    if (result.error?.status === 429) setMessage("Too many attempts. Wait a minute and try again.");
    else if (result.error) setMessage("Couldn't send the email. Try again.");
    else setEmailSent(true);
  }

  if (emailSent) {
    return (
      <div className="flex flex-col gap-3" role="status">
        <p className="text-lg font-medium">Check your email</p>
        <p className="text-zinc-600 dark:text-zinc-400">
          If this address can sign in, a link is on its way. It works once and expires in 10 minutes.
        </p>
        <button type="button" className="self-start text-sm underline" onClick={() => setEmailSent(false)}>
          Use another address
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {message && (
        <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-800 dark:bg-red-950 dark:text-red-200">
          {message}
        </p>
      )}

      {methods.passkey && (
        <button type="button" onClick={signInWithPasskey} disabled={busy} className={primaryButton}>
          Sign in with a passkey
        </button>
      )}

      {methods.google && (
        <button type="button" onClick={signInWithGoogle} disabled={busy} className={secondaryButton}>
          Continue with Google
        </button>
      )}

      {methods.emailLink && (
        <form action={sendEmailLink} className="flex flex-col gap-3">
          {(methods.passkey || methods.google) && <Divider />}
          <label htmlFor="email" className="text-sm font-medium">
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            required
            // "webauthn" lets the browser offer saved passkeys here (see the effect above).
            autoComplete="username webauthn"
            inputMode="email"
            className="h-12 rounded-lg border border-zinc-300 bg-white px-4 text-base dark:border-zinc-700 dark:bg-zinc-900"
          />
          <button type="submit" disabled={busy} className={secondaryButton}>
            Email me a link
          </button>
        </form>
      )}
    </div>
  );
}

function Divider() {
  return (
    <div className="my-2 flex items-center gap-3 text-sm text-zinc-500">
      <span className="h-px flex-1 bg-zinc-200 dark:bg-zinc-800" />
      or
      <span className="h-px flex-1 bg-zinc-200 dark:bg-zinc-800" />
    </div>
  );
}

function describeError(code: string): string {
  // The sign-up gate (src/lib/auth/server.ts) refuses with SIGN_UP_NOT_ALLOWED; Better Auth
  // reports it on the redirect as that code or as a generic "couldn't create user".
  if (/sign_up_not_allowed|unable_to_create_user|signup/i.test(code)) {
    return "This email can't sign up for this app.";
  }
  if (/expired|invalid_token/i.test(code)) return "That link has expired or was already used. Ask for a new one.";
  return "Sign-in didn't work. Try again.";
}

// Buttons are 48px tall: comfortable thumb targets on a phone.
const primaryButton =
  "h-12 rounded-lg bg-zinc-900 px-4 font-medium text-white disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900";
const secondaryButton =
  "h-12 rounded-lg border border-zinc-300 px-4 font-medium disabled:opacity-50 dark:border-zinc-700";
