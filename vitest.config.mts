import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    // Use the "@/..." alias from tsconfig.json
    tsconfigPaths: true,
  },
  test: {
    // Unit tests cover server-side logic in src/modules, so plain Node is enough.
    // Switch a single file to the browser-like env with a `// @vitest-environment jsdom` comment.
    environment: "node",
    include: ["src/**/*.test.ts", "src/**/*.test.tsx"],
    // No modules exist yet; remove this once the first test lands.
    passWithNoTests: true,
  },
});
