import { invoke } from "@tauri-apps/api/core";
import { emitTo, listen } from "@tauri-apps/api/event";
import { getCurrentWebview } from "@tauri-apps/api/webview";
import { readImage, writeImage } from "@tauri-apps/plugin-clipboard-manager";
import { register, unregister } from "@tauri-apps/plugin-global-shortcut";
import { open, save } from "@tauri-apps/plugin-dialog";
import { openUrl } from "@tauri-apps/plugin-opener";
import { load, type Store } from "@tauri-apps/plugin-store";
import type { OcrPage } from "../core/detect";
import { detectOs } from "../core/os";
import {
  SaveRefusedError,
  type AlertAction,
  type Background,
  type LoadedImage,
  type MenuAction,
  type Platform,
  type TrayAction,
} from "./types";

const IMAGE_EXTENSIONS = ["png", "jpg", "jpeg", "webp", "bmp", "gif", "heic", "heif"];

let store: Promise<Store> | undefined;
const settingsStore = () => (store ??= load("settings.json", { autoSave: false, defaults: {} }));

const basename = (path: string) => path.split(/[\\/]/).pop() ?? path;
const dirname = (path: string) =>
  path.slice(0, Math.max(path.lastIndexOf("/"), path.lastIndexOf("\\")) + 1);

async function readFromDisk(path: string): Promise<LoadedImage> {
  const buffer = await invoke<ArrayBuffer>("read_image_file", { path });
  return { bytes: new Uint8Array(buffer), name: basename(path), path };
}

async function rgbaToPng(rgba: Uint8Array, width: number, height: number): Promise<Uint8Array> {
  const canvas = new OffscreenCanvas(width, height);
  canvas
    .getContext("2d")
    ?.putImageData(new ImageData(new Uint8ClampedArray(rgba), width, height), 0, 0);
  const blob = await canvas.convertToBlob({ type: "image/png" });
  return new Uint8Array(await blob.arrayBuffer());
}

async function readClipboardImage(): Promise<LoadedImage | null> {
  try {
    const image = await readImage();
    const { width, height } = await image.size();
    return { bytes: await rgbaToPng(await image.rgba(), width, height), name: "clipboard.png" };
  } catch {
    return null;
  }
}

const background: Background = {
  watch: (enabled) => invoke("watch_screenshots", { enabled }),
  onScreenshot: (handler) =>
    listen<{ path: string | null }>("screenshot", ({ payload }) => {
      const image = payload.path ? readFromDisk(payload.path) : readClipboardImage();
      image.then((found) => found && handler(found)).catch(() => undefined);
    }),
  showAlert: (data) => invoke("show_alert", { data }),
  closeAlert: () => invoke("close_alert"),
  onAlertAction: (handler) => listen<AlertAction>("alert-action", (e) => handler(e.payload)),
  sendAlertAction: (action) => emitTo("main", "alert-action", action),
  onAlertUpdate: (handler) => listen<string>("alert-update", (e) => handler(e.payload)),
  onHidden: (handler) => listen("hidden", () => handler()),
  setTray: (labels, watching) => invoke("set_tray", { labels, watching }),
  onTrayAction: (handler) => listen<TrayAction>("tray-action", (e) => handler(e.payload)),
  setKeepRunning: (keepRunning) => invoke("set_background", { keepRunning }),
  setLaunchAtLogin: (enabled) => invoke("set_launch_at_login", { enabled }),
};

export const tauri: Platform = {
  os: detectOs(navigator.userAgent),
  systemLocale: navigator.language,
  hasGlobalShortcut: true,
  registerShortcut: (accelerator, onPressed) =>
    register(accelerator, (event) => {
      if (event.state === "Pressed") onPressed();
    }),
  unregisterShortcut: (accelerator) => unregister(accelerator),
  // Through Rust, which also brings back the Dock icon that hiding the window removed on macOS.
  bringToFront: () => invoke("show_main"),
  nativeOcr: (png) => invoke<OcrPage>("native_ocr", png),
  setMenuLabels: (labels) => invoke("set_menu_labels", { labels }),
  onMenuAction: (handler) => listen<MenuAction>("menu-action", (e) => handler(e.payload)),
  pickImages: async () => {
    const paths = await open({
      multiple: true,
      filters: [{ name: "Images", extensions: IMAGE_EXTENSIONS }],
    });
    return Array.isArray(paths) ? Promise.all(paths.map(readFromDisk)) : [];
  },
  takeSharedImages: () => Promise.resolve([]),
  readClipboardImage,
  // Tells the screenshot watch that this clipboard change is SafeShot's own export.
  copyImage: async (png) => {
    await invoke("quiet_clipboard");
    await writeImage(png);
  },
  saveImage: async (bytes, suggestedName, originalPath) => {
    const jpeg = /\.jpe?g$/i.test(suggestedName);
    const target = await save({
      defaultPath: originalPath ? dirname(originalPath) + suggestedName : suggestedName,
      filters: [
        jpeg ? { name: "JPEG", extensions: ["jpg", "jpeg"] } : { name: "PNG", extensions: ["png"] },
      ],
    });
    if (!target) return false;
    const headers: Record<string, string> = { "x-target": encodeURIComponent(target) };
    if (originalPath) headers["x-original"] = encodeURIComponent(originalPath);
    try {
      await invoke("save_image_file", bytes, { headers });
    } catch (error) {
      if (String(error).includes("overwrite")) throw new SaveRefusedError();
      throw error;
    }
    return true;
  },
  onFileDrop: ({ hover, images, failed }) =>
    getCurrentWebview().onDragDropEvent((event) => {
      const { type } = event.payload;
      hover(type === "enter" || type === "over");
      if (type !== "drop") return;
      const paths = event.payload.paths.filter((p) =>
        IMAGE_EXTENSIONS.includes(p.split(".").pop()?.toLowerCase() ?? ""),
      );
      if (paths.length === 0) return failed();
      Promise.all(paths.map(readFromDisk)).then(images, failed);
    }),
  loadSettings: async () => (await settingsStore()).get("settings"),
  saveSettings: async (settings) => {
    const s = await settingsStore();
    await s.set("settings", settings);
    await s.save();
  },
  openUrl: (url) => openUrl(url),
  background,
};
