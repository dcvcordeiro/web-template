/// <reference lib="esnext" />
/// <reference lib="webworker" />
// The service worker. It is not part of the Next.js bundle: the /serwist route
// compiles it with esbuild. It runs in the browser in its own worker context.
import type { PrecacheEntry, RuntimeCaching, SerwistGlobalConfig } from "serwist";
import { CacheFirst, ExpirationPlugin, NetworkOnly, Serwist } from "serwist";

declare global {
  interface WorkerGlobalScope extends SerwistGlobalConfig {
    // Replaced at build time with the list of files to precache
    __SW_MANIFEST: (PrecacheEntry | string)[] | undefined;
  }
}

declare const self: ServiceWorkerGlobalScope;

// Only files that are identical for every user may be cached. Pages, page data
// (RSC requests) and /api responses always go to the network, so nothing private
// stays on the device after logout. See docs/adr/0001-service-worker-caches-no-pages.md.
// (We don't use Serwist's `defaultCache`: it caches pages and /api responses.)
const runtimeCaching: RuntimeCaching[] = [
  {
    // Build output: file names contain a content hash, so a cached copy never goes stale.
    // Most of these are precached already; this catches any the precache list missed.
    matcher: ({ sameOrigin, url }) => sameOrigin && url.pathname.startsWith("/_next/static/"),
    handler: new CacheFirst({
      cacheName: "next-static",
      plugins: [new ExpirationPlugin({ maxEntries: 200, maxAgeSeconds: 30 * 24 * 60 * 60 })],
    }),
  },
  {
    // Everything else: network only. This rule must stay, and stay last: Serwist
    // attaches the offline fallback below to these rules, so without it a failed
    // page load would show the browser's error page instead of /~offline.
    matcher: () => true,
    handler: new NetworkOnly(),
  },
];

const serwist = new Serwist({
  precacheEntries: self.__SW_MANIFEST,
  // A new version takes over as soon as it is installed, instead of waiting
  // for every open tab of the app to close.
  skipWaiting: true,
  clientsClaim: true,
  navigationPreload: true,
  runtimeCaching,
  fallbacks: {
    entries: [
      {
        // A page navigation that fails (no network, nothing cached) shows this instead
        url: "/~offline",
        matcher({ request }) {
          return request.destination === "document";
        },
      },
    ],
  },
});

serwist.addEventListeners();
