import { fileURLToPath } from "node:url";
import { configDefaults, defineConfig } from "vitest/config";
import tsconfigPaths from "vite-tsconfig-paths";

export default defineConfig({
  plugins: [tsconfigPaths({ projects: ["./tsconfig.json"] })],
  resolve: {
    alias: {
      "server-only": fileURLToPath(new URL("./tests/server-only.ts", import.meta.url))
    }
  },
  test: {
    env: { NEXT_PUBLIC_APP_BACKEND: 'sqlite' },
    environment: "jsdom",
    // Other checkouts of this project have their own copies of the tests.
    exclude: [...configDefaults.exclude, "**/.worktrees/**", "tests/e2e/**"],
    // Password hashing and child processes are slow when test files run side by side.
    testTimeout: 20_000,
    globals: true,
    setupFiles: ["./tests/setup.ts"]
  }
});
