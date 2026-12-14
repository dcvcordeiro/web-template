import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Offline",
};

// Shown by the service worker when a page can't be loaded and isn't cached.
// It is precached when the service worker installs, possibly before login, so it
// must stay static and show no user data (that's why there's no session check).
export default function OfflinePage() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
      <h1 className="text-2xl font-semibold">You&apos;re offline</h1>
      <p className="text-zinc-600 dark:text-zinc-400">
        This page isn&apos;t available without a connection. Try again once you&apos;re back online.
      </p>
    </main>
  );
}
