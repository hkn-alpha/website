import { configDefaults, defineConfig } from "vitest/config";
import { svelte } from "@sveltejs/vite-plugin-svelte";

export default defineConfig({
  plugins: [svelte({ hot: !process.env.VITEST })],
  test: {
    globals: true,
    environment: "jsdom",
    // These need the Firestore emulator; see vitest.rules.config.ts
    exclude: [...configDefaults.exclude, "test/rules/**"],
  },
});
