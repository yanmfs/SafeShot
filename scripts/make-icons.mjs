// Renders public/icon.svg to a 1024px PNG with Chromium; `pnpm tauri icon` produces the rest.
// `--web` renders only the icons of the web version (web/icons), which are committed, and `--tray`
// only the menu bar and tray icons in src-tauri/icons.
import { chromium } from "playwright";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

const icon = readFileSync("public/icon.svg", "utf8");
const webOnly = process.argv.includes("--web");
const trayOnly = process.argv.includes("--tray");
// The macOS menu bar wants a black "template" drawing that the system tints for light and dark bars.
const trayTemplate = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 22 22"><rect x="4.5" y="4" width="9" height="2.6" rx="1.3"/><rect x="2.5" y="8.6" width="17" height="5.2" rx="1.2"/><rect x="4.5" y="15.6" width="7" height="2.6" rx="1.3"/></svg>`;
const browser = await chromium.launch({ channel: "chromium" });

async function render(size, path, { bleed = false, svg = icon } = {}) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  // Maskable and Apple icons are cropped by the system, so the mark sits inside a full square.
  const body = bleed
    ? `<div style="width:${size}px;height:${size}px;background:#0F1520;display:grid;place-items:center">
         <div style="width:${size * 0.78}px;height:${size * 0.78}px">${svg}</div></div>`
    : svg;
  await page.setContent(
    `<style>html,body{margin:0;background:transparent}svg{width:100%;height:100%;display:block}</style>
     <div style="width:${size}px;height:${size}px">${body}</div>`,
  );
  writeFileSync(path, await page.screenshot({ omitBackground: true }));
  await page.close();
}

if (!webOnly && !trayOnly) await render(1024, "src-tauri/icon-source.png");
if (!webOnly) {
  await render(44, "src-tauri/icons/tray.png", { svg: trayTemplate });
  await render(32, "src-tauri/icons/tray-color.png");
}
if (!trayOnly) {
  mkdirSync("web/icons", { recursive: true });
  await render(192, "web/icons/icon-192.png");
  await render(512, "web/icons/icon-512.png");
  await render(512, "web/icons/maskable-512.png", { bleed: true });
  await render(180, "web/icons/apple-touch-icon.png", { bleed: true });
}
await browser.close();
