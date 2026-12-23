import { defineConfig } from "vitest/config";

// These tests need the Firebase emulators: run them with `npm run test:rules`
export default defineConfig({
  test: {
    globals: true,
    environment: "node",
    include: ["test/rules/**/*.test.ts"],
    // One file at a time, because they share an emulator
    singleThread: true,
  },
});
