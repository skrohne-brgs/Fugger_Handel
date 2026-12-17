import { defineConfig } from "vite";

// base "./" damit die gebaute Seite auch per file:// in der Mac-App lädt.
export default defineConfig({
  base: "./",
  build: { outDir: "dist", assetsInlineLimit: 0 },
  test: { include: ["tests/**/*.test.ts"] },
});
