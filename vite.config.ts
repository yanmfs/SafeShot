import { createHash } from "node:crypto";
import { cpSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, relative, resolve, sep } from "node:path";
import { defineConfig } from "vitest/config";
import type { Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

const host = process.env.TAURI_DEV_HOST;

// Same rule as the desktop app (tauri.conf.json): the page talks only to its own origin, so the
// image cannot leave the device even if a dependency tried. GitHub Pages sets no headers, so the
// policy travels in a meta tag.
const WEB_CSP = [
  "default-src 'self'",
  "script-src 'self' 'wasm-unsafe-eval'",
  "worker-src 'self' blob:",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "connect-src 'self' data: blob:",
  "font-src 'self'",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

function filesIn(dir: string): string[] {
  return readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => relative(dir, join(entry.parentPath, entry.name)).split(sep).join("/"));
}

// Turns the build into an installable app that works offline and accepts shared images.
function webApp(): Plugin {
  let outDir = "";
  return {
    name: "safeshot-web-app",
    apply: "build",
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir);
    },
    transformIndexHtml: () => [
      {
        tag: "meta",
        attrs: { "http-equiv": "Content-Security-Policy", content: WEB_CSP },
        injectTo: "head-prepend",
      },
      { tag: "link", attrs: { rel: "manifest", href: "manifest.webmanifest" }, injectTo: "head" },
      {
        tag: "link",
        attrs: { rel: "apple-touch-icon", href: "icons/apple-touch-icon.png" },
        injectTo: "head",
      },
    ],
    closeBundle() {
      cpSync("web/icons", join(outDir, "icons"), { recursive: true });
      cpSync("web/manifest.webmanifest", join(outDir, "manifest.webmanifest"));
      // The OCR files are large and only needed once an image is opened, so they are stored on
      // first use instead of on install.
      const shell = filesIn(outDir).filter((f) => !f.startsWith("ocr/") && f !== "sw.js");
      const hash = createHash("sha256");
      for (const file of shell.sort()) hash.update(file).update(readFileSync(join(outDir, file)));
      const worker = readFileSync("web/sw.js", "utf8")
        .replace("__VERSION__", hash.digest("hex").slice(0, 12))
        .replace('["__SHELL__"]', JSON.stringify(shell));
      writeFileSync(join(outDir, "sw.js"), worker);
    },
  };
}

export default defineConfig(({ mode }) => ({
  base: mode === "web" ? "/SafeShot/" : "/",
  plugins: [react(), tailwindcss(), mode === "web" && webApp()],
  clearScreen: false,
  server: {
    port: 1420,
    strictPort: true,
    host: host || false,
    hmr: host ? { protocol: "ws", host, port: 1421 } : undefined,
    watch: { ignored: ["**/src-tauri/**"] },
  },
  test: {
    environment: "node",
    include: ["src/**/*.test.ts", "tests/**/*.test.ts"],
  },
}));
