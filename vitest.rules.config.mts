import { defineConfig } from "vitest/config";

// Security rules tests run against the Firebase emulators (npm run test:rules).
// Files run one at a time because they share emulator state.
export default defineConfig({
  test: {
    include: ["tests/rules/**/*.test.ts"],
    environment: "node",
    fileParallelism: false,
    testTimeout: 30_000,
    hookTimeout: 60_000,
  },
});
