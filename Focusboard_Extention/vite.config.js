import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

/**
 * Copies root manifest.json into `dist/` so the build output is directly loadable in Chrome.
 */
function copyExtensionManifest() {
  return {
    name: "copy-extension-manifest",
    closeBundle() {
      const distDir = resolve(__dirname, "dist");
      if (!existsSync(distDir)) {
        mkdirSync(distDir, { recursive: true });
      }
      const manifestSrc = resolve(__dirname, "manifest.json");
      if (existsSync(manifestSrc)) {
        copyFileSync(manifestSrc, resolve(distDir, "manifest.json"));
      }
    }
  };
}

export default defineConfig({
  plugins: [react(), copyExtensionManifest()],
  build: {
    outDir: "dist",
    emptyOutDir: true,
    rollupOptions: {
      input: {
        main: resolve(__dirname, "index.html"),
        blocked: resolve(__dirname, "blocked.html"),
        background: resolve(__dirname, "background.js")
      },
      output: {
        entryFileNames: (chunkInfo) =>
          chunkInfo.name === "background"
            ? "background.js"
            : "assets/[name]-[hash].js"
      }
    }
  },
  test: {
    environment: "node"
  }
});
