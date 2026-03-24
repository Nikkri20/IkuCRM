import { cpSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";
import { defineConfig } from "vite";

const projectDir = fileURLToPath(new URL(".", import.meta.url));
const rootDir = resolve(projectDir, "public");
const pagesDir = resolve(rootDir, "pages");
const sourceAssetsDir = resolve(rootDir, "assets");
const distDir = resolve(projectDir, "dist");
const apiProxyTarget = process.env.IKUCRM_API_PROXY_TARGET || "http://127.0.0.1:8000";
const devNoCacheHeaders = {
  "Cache-Control": "no-store, max-age=0, must-revalidate",
  Pragma: "no-cache",
  Expires: "0"
};

function copyRuntimeAssetsPlugin() {
  return {
    name: "copy-runtime-assets",
    closeBundle() {
      if (!existsSync(sourceAssetsDir)) {
        return;
      }

      cpSync(sourceAssetsDir, resolve(distDir, "assets"), {
        recursive: true,
        force: true,
        filter(source) {
          return !source.startsWith(resolve(sourceAssetsDir, "styles"));
        }
      });
    }
  };
}

export default defineConfig({
  root: rootDir,
  base: "./",
  publicDir: false,
  plugins: [copyRuntimeAssetsPlugin()],
  server: {
    host: "127.0.0.1",
    port: 4273,
    strictPort: true,
    headers: devNoCacheHeaders,
    proxy: {
      "/api": {
        target: apiProxyTarget,
        changeOrigin: true
      }
    }
  },
  preview: {
    host: "127.0.0.1",
    port: 4273,
    strictPort: true,
    headers: devNoCacheHeaders
  },
  build: {
    outDir: distDir,
    emptyOutDir: true,
    assetsDir: "assets",
    rollupOptions: {
      input: {
        index: resolve(rootDir, "index.html"),
        clients: resolve(rootDir, "clients.html"),
        lawyers: resolve(rootDir, "lawyers.html"),
        organizer: resolve(rootDir, "organizer.html"),
        workspace: resolve(rootDir, "workspace.html"),
        "pages/index": resolve(pagesDir, "index.html"),
        "pages/clients": resolve(pagesDir, "clients.html"),
        "pages/lawyers": resolve(pagesDir, "lawyers.html"),
        "pages/organizer": resolve(pagesDir, "organizer.html"),
        "pages/workspace": resolve(pagesDir, "workspace.html")
      }
    }
  }
});
