import { spawnSync } from "node:child_process";
import { createSerwistRoute } from "@serwist/turbopack";

// Serves the compiled service worker at /serwist/sw.js (plus its source map).
//
// No session check here, on purpose: the browser fetches the service worker script
// itself, outside any page, and it must load before login too. It contains only
// our own app code and a list of static asset URLs, never user data.

// The revision changes on every deploy, so the precached offline page is refreshed.
// Vercel builds have no .git folder, so read the commit from Vercel's env var first.
const revision =
  process.env.VERCEL_GIT_COMMIT_SHA ??
  (spawnSync("git", ["rev-parse", "HEAD"], { encoding: "utf-8" }).stdout?.trim() ||
    crypto.randomUUID());

const serwist = createSerwistRoute({
  swSrc: "src/app/sw.ts",
  additionalPrecacheEntries: [{ url: "/~offline", revision }],
  // Use the native esbuild binary (faster) instead of the WebAssembly build
  useNativeEsbuild: true,
});

// createSerwistRoute also returns `dynamic`, `dynamicParams` and `revalidate`, but
// Next rejects those segment options when `cacheComponents` is on.
// generateStaticParams alone is enough for the files to be built at build time.
export const { generateStaticParams, GET } = serwist;
