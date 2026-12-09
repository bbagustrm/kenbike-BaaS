import { defineConfig } from "vitest/config";

// Tests are pure logic (no DOM), so the node environment is much faster than jsdom.
// Add `// @vitest-environment jsdom` to a file that needs the DOM.
export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    environment: "node",
    include: ["**/*.test.{ts,tsx}"],
    exclude: ["node_modules", ".next"],
    // Dummy values so modules that read lib/env/public can be imported in tests.
    env: {
      NEXT_PUBLIC_SITE_URL: "http://localhost:3000",
      NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
      NEXT_PUBLIC_SUPABASE_ANON_KEY: "test-anon-key",
    },
  },
});
