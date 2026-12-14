import Link from "next/link";
import { requireSession } from "@/lib/auth/session";
import { signOut } from "./actions";

export default async function Home() {
  const { user } = await requireSession();

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-5 py-10">
      <h1 className="text-2xl font-semibold tracking-tight">Hi, {user.name || user.email}</h1>
      <p className="text-zinc-600 dark:text-zinc-400">
        You&apos;re signed in as {user.email}. Replace this page with your app.
      </p>
      <nav className="flex flex-col gap-3">
        <Link href="/settings/security" className="rounded-lg border border-zinc-200 px-4 py-3 dark:border-zinc-800">
          Security settings
        </Link>
        <form action={signOut}>
          <button type="submit" className="w-full rounded-lg border border-zinc-200 px-4 py-3 text-left dark:border-zinc-800">
            Sign out
          </button>
        </form>
      </nav>
    </main>
  );
}
