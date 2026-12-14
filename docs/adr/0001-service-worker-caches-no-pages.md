# The service worker caches no pages or API responses

The app shows private, per-user data behind a login, and the service worker's cache outlives the session: it survives logout, session expiry and another person signing in on the same browser. So the worker caches only files that are the same for every user: the precached build output and `public/` files, `/_next/static/*`, and the static `/~offline` page. Pages, page data (RSC requests) and `/api/*` always go to the network. When the network fails, the user sees `/~offline`. We chose this over Serwist's `defaultCache`, which caches pages and API responses with a network-first strategy.

## Considered options

- **`defaultCache` (cache pages) and clear the caches on sign-out.** Rejected: the clear only runs on an explicit logout. An expired session or a shared browser leaves the data readable without a login.
- **Store selected data on the device on purpose (IndexedDB) for offline reading.** Not rejected for good, just not a template default. An app that needs offline reading adds it for that data only and records its own ADR.

## Consequences

- Without a connection, every page except `/~offline` is unavailable, including pages visited before.
- Don't add `defaultCache` back, and don't add a runtime caching rule for pages or `/api` without revisiting this ADR.
- The `NetworkOnly` catch-all rule in `src/app/sw.ts` must stay last: Serwist attaches the offline fallback to runtime caching rules, so it is what makes `/~offline` appear.
